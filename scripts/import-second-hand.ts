/**
 * 从 QQ 群聊导出 JSON 中提取二手物品买卖帖子并入库。
 *
 * 用法：
 *   pnpm import:second-hand              正式运行（写数据库）
 *   pnpm import:second-hand -- --dry-run 只打印结果，不写数据库
 *
 * 流程：预过滤（丢系统消息/纯图片消息）
 *       -> 预处理去重（已入库 id / 文件内重复 id / 同用户 24h 内相同正文）
 *       -> 批量 LLM 判断并抽取 -> 按 uin 补建 users -> 写入 second_hand_posts
 */

import './load-env';
import fs from 'node:fs';
import crypto from 'node:crypto';
import OpenAI from 'openai';
import bcrypt from 'bcryptjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../app/lib/db';

const DRY_RUN = process.argv.includes('--dry-run');
const BATCH_SIZE = 20;
const CONCURRENCY = 5;

const POST_TYPES = [
  '学习资料',
  '生活用品',
  '电子产品',
  '服饰鞋包',
  '交通工具',
  '健身运动',
  '其他',
] as const;

// ---------- 1. 文字提取与预过滤 ----------

/** 导出 JSON 中消息正文里的一段元素（只声明脚本实际消费的字段） */
interface ExportElement {
  type: string;
  data?: { text?: string; messages?: ExportMessage[] };
}

/** 导出 JSON 中的一条消息 */
interface ExportMessage {
  id?: string;
  time: string;
  system?: boolean;
  sender?: { uin?: string | number; name?: string };
  content?: { elements?: ExportElement[] };
}

interface Candidate {
  id: string;
  uin: string;
  nickname: string;
  time: string;
  text: string;
}

/** 提取一条叶子消息中的纯文字（reply / image / video / forward 跳过） */
function extractLeafText(msg: ExportMessage): string {
  const parts: string[] = [];
  for (const el of msg?.content?.elements ?? []) {
    if (el.type === 'text' && typeof el.data?.text === 'string') {
      parts.push(el.data.text.trim());
    }
  }
  return parts.filter(Boolean).join('\n');
}

/**
 * 递归展开一条消息：若含 forward，则继续拆开子消息；
 * 叶子消息提取文字后推入 candidates。
 * author 始终锁定为最外层发帖人（群里真正发出这条消息的人）。
 */
function expandMessage(
  msg: ExportMessage,
  author: { uin: string; nickname: string; time: string },
  candidates: Candidate[],
  counters: { droppedNoText: number },
): void {
  const forwardEl = msg.content?.elements?.find((el) => el.type === 'forward');
  if (forwardEl) {
    const subs = forwardEl.data?.messages ?? [];
    if (subs.length === 0) {
      counters.droppedNoText++;
      return;
    }
    for (const sub of subs) {
      expandMessage(sub, author, candidates, counters);
    }
    return;
  }

  const text = extractLeafText(msg);
  if (!text) {
    counters.droppedNoText++;
    return;
  }
  candidates.push({
    id: msg.id ?? '',
    uin: author.uin,
    nickname: author.nickname,
    time: author.time,
    text,
  });
}

/** 输入 jsonPath，输出 Candidate 数组 */
function collectCandidates(jsonPath: string): Candidate[] {
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as { messages?: ExportMessage[] };
  const candidates: Candidate[] = [];
  let droppedSystem = 0;
  const counters = { droppedNoText: 0 };

  for (const msg of data.messages ?? []) {
    if (msg.system === true) {
      droppedSystem++;
      continue;
    }
    const uin = msg.sender?.uin;
    if (!uin) {
      counters.droppedNoText++;
      continue;
    }
    expandMessage(
      msg,
      {
        uin: String(uin),
        nickname: msg.sender?.name ?? '',
        time: msg.time,
      },
      candidates,
      counters,
    );
  }

  console.log(
    `预过滤完成：候选 ${candidates.length} 条，丢弃系统消息 ${droppedSystem} 条，丢弃无文字消息 ${counters.droppedNoText} 条`,
  );
  return candidates;
}

// ---------- 2. LLM 批量判断与抽取 ----------

interface LlmResult {
  index: number;
  isSecondHand: boolean;
  itemName: string | null;
  sellingType: '求购' | '出售' | null;
  priceYuan: number | null;
  postType: (typeof POST_TYPES)[number] | null;
}

const SYSTEM_PROMPT = `你是校园二手交易群的消息分析助手。给你一批编号的群消息，请逐条判断并抽取信息。

判断规则：
1. 只收录单纯的二手物品买卖帖子（出售或求购实体物品）。
2. 以下内容一律不算二手帖：代拿代取、代课、代刷网课、代跑、求租/出租房屋、拼车、兼职招聘、广告、闲聊、提问、组队等。
3. 必须能从文字中确定具体的物品名称才算二手帖；物品不明的（如"出闲置，看图"且文字中没有物品信息）不算。

对每条消息输出：
- index: 消息编号（原样返回）
- isSecondHand: 是否二手物品买卖帖
- itemName: 物品名称（简洁名词，如"收纳支架""高等数学教材"），非二手帖或无法确定时为 null
- sellingType: "求购" 或 "出售"，无法判断时默认 "出售"，非二手帖为 null
- priceYuan: 价格（元，数字）。"2r"表示2元，"面议"/"自带价"/未提及价格时为 null，非二手帖为 null
- postType: 物品类型，只能是以下之一：${POST_TYPES.join('、')}。非二手帖为 null

只输出 JSON，格式：{"results": [...]}`;

/** LLM 返回的单条结果：除 index 外都未经校验，逐项判断后再使用 */
interface RawLlmResult {
  index: number;
  isSecondHand?: unknown;
  itemName?: unknown;
  sellingType?: unknown;
  priceYuan?: unknown;
  postType?: unknown;
}

function parseLlmResults(raw: string | null | undefined): LlmResult[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    const arr = Array.isArray(parsed) ? parsed : (parsed as { results?: unknown }).results;
    if (!Array.isArray(arr)) return null;
    return (arr as RawLlmResult[])
      .filter((r) => typeof r?.index === 'number')
      .map((r) => ({
        index: r.index,
        isSecondHand: r.isSecondHand === true,
        itemName: typeof r.itemName === 'string' && r.itemName.trim() ? r.itemName.trim() : null,
        sellingType: r.sellingType === '求购' || r.sellingType === '出售' ? r.sellingType : null,
        priceYuan:
          typeof r.priceYuan === 'number' && Number.isFinite(r.priceYuan) && r.priceYuan >= 0
            ? r.priceYuan
            : null,
        postType: POST_TYPES.find((t) => t === r.postType) ?? null,
      }));
  } catch {
    return null;
  }
}

async function callLlm(openai: OpenAI, userContent: string): Promise<string | null | undefined> {
  const completion = await openai.chat.completions.create({
    model: process.env.LLM_MODEL as string,
    stream: false,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
  });
  return completion.choices[0]?.message?.content;
}

function buildUserContent(batch: { localIndex: number; text: string }[]): string {
  return batch.map((c) => `【${c.localIndex}】\n${c.text}`).join('\n\n');
}

/** 判断一批消息；失败重试一次，再失败降级为逐条调用 */
async function classifyBatch(openai: OpenAI, batch: Candidate[]): Promise<LlmResult[]> {
  const payload = batch.map((c, i) => ({ localIndex: i, text: c.text }));

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callLlm(openai, buildUserContent(payload));
      const results = parseLlmResults(raw);
      if (results) return results;
      console.warn(`批次解析失败（第 ${attempt + 1} 次），${attempt === 0 ? '重试' : '降级逐条处理'}`);
    } catch (error) {
      console.warn(`批次调用失败（第 ${attempt + 1} 次）：`, error);
    }
  }

  if (batch.length === 1) return [];
  const settled = await Promise.all(
    batch.map(async (c, i) => {
      try {
        const raw = await callLlm(openai, buildUserContent([{ localIndex: i, text: c.text }]));
        return parseLlmResults(raw) ?? [];
      } catch {
        return [];
      }
    }),
  );
  return settled.flat();
}

/** 简单并发池 */
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

// ---------- 3. 入库 ----------

/** 查出库中已有的来源消息 id，用于预处理阶段去重（跳过已入库的消息，不再送 LLM） */
async function fetchExistingSourceMsgIds(): Promise<Set<string>> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT source_msg_id FROM second_hand_posts WHERE source_msg_id IS NOT NULL',
  );
  return new Set(rows.map((r) => String(r.source_msg_id)));
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * 预处理去重：
 * 1. 跳过已入库的消息 id
 * 2. 去掉同一文件内的重复消息 id
 * 3. 同用户在 24 小时内正文完全相同的新消息跳过（只保留窗口内首次）
 */
function dedupeCandidates(candidates: Candidate[], existingIds: Set<string>): Candidate[] {
  const seenIds = new Set<string>();
  /** key = uin + 正文 → 已保留消息的时间戳列表 */
  const keptTimesByContent = new Map<string, number[]>();
  const fresh: Candidate[] = [];
  let droppedExisting = 0;
  let droppedInFile = 0;
  let droppedSameContent = 0;
  for (const c of candidates) {
    if (c.id) {
      if (existingIds.has(c.id)) {
        droppedExisting++;
        continue;
      }
      if (seenIds.has(c.id)) {
        droppedInFile++;
        continue;
      }
      seenIds.add(c.id);
    }
    const contentKey = `${c.uin}\0${c.text}`;
    const t = new Date(c.time).getTime();
    const prevTimes = keptTimesByContent.get(contentKey) ?? [];
    const within24h =
      Number.isNaN(t)
        ? prevTimes.length > 0 // 时间无效时：同用户同正文只留一条
        : prevTimes.some((pt) => !Number.isNaN(pt) && Math.abs(t - pt) <= TWENTY_FOUR_HOURS_MS);
    if (within24h) {
      droppedSameContent++;
      continue;
    }
    prevTimes.push(t); // 无效时间也会记入，保证后续同正文能被跳过
    keptTimesByContent.set(contentKey, prevTimes);
    fresh.push(c);
  }
  console.log(
    `预处理去重：跳过已入库 ${droppedExisting} 条，文件内重复 id ${droppedInFile} 条，同用户24h内相同正文 ${droppedSameContent} 条，剩余 ${fresh.length} 条送 LLM`,
  );
  return fresh;
}

interface ConfirmedPost {
  candidate: Candidate;
  itemName: string;
  sellingType: '求购' | '出售';
  priceCent: number | null;
  postType: (typeof POST_TYPES)[number];
}
const userIdCache = new Map<string, number>();

async function findOrCreateUser(uin: string, nickname: string): Promise<number> {
  const cached = userIdCache.get(uin);
  if (cached !== undefined) return cached;

  const qqUsername = `qq_${uin}`;
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE user_qq_number = ? OR username = ? OR username = ? LIMIT 1',
    [uin, uin, qqUsername],
  );
  if (rows.length > 0) {
    userIdCache.set(uin, rows[0].id);
    return rows[0].id;
  }

  const placeholderPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (username, password, nickname, user_qq_number, user_group, create_time) VALUES (?, ?, ?, ?, 'normal', ?)",
    [qqUsername, placeholderPassword, nickname || qqUsername, uin, new Date()],
  );
  userIdCache.set(uin, result.insertId);
  console.log(`新建用户：${qqUsername}（昵称：${nickname}，id=${result.insertId}）`);
  return result.insertId;
}

/** 插入一条二手帖；返回 'inserted' | 'duplicate'（按 消息id+物品名 去重） */
async function insertPost(post: ConfirmedPost): Promise<'inserted' | 'duplicate'> {
  const authorId = await findOrCreateUser(post.candidate.uin, post.candidate.nickname);
  const sourceMsgId = post.candidate.id || null;
  // 有消息 id 时用 INSERT IGNORE 命中唯一索引即跳过；无 id 无法去重，直接插入
  const verb = sourceMsgId ? 'INSERT IGNORE' : 'INSERT';
  const [result] = await pool.query<ResultSetHeader>(
    `${verb} INTO second_hand_posts
       (author_id, post_item_name, price_cent, content, selling_type, post_type, create_time, imgs_url, source_msg_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
    [
      authorId,
      post.itemName,
      post.priceCent,
      post.candidate.text,
      post.sellingType,
      post.postType,
      new Date(post.candidate.time),
      sourceMsgId,
    ],
  );
  return result.affectedRows === 1 ? 'inserted' : 'duplicate';
}

// ---------- 主流程 ----------

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--dry-run" && a !== "--");
  const jsonPath = args[0];
  if (!jsonPath) {
    console.error("用法: pnpm import:second-hand -- <json路径>");
    process.exit(1);
  }
  const candidates = collectCandidates(jsonPath);
  const freshCandidates = dedupeCandidates(candidates, await fetchExistingSourceMsgIds());

  const openai = new OpenAI({
    baseURL: process.env.LLM_BASE_URL,
    apiKey: process.env.LLM_API_KEY,
  });

  const batches: Candidate[][] = [];
  for (let i = 0; i < freshCandidates.length; i += BATCH_SIZE) {
    batches.push(freshCandidates.slice(i, i + BATCH_SIZE));
  }

  let doneBatches = 0;
  const batchResults = await mapWithConcurrency(batches, CONCURRENCY, async (batch) => {
    const results = await classifyBatch(openai, batch);
    doneBatches++;
    if (doneBatches % 10 === 0 || doneBatches === batches.length) {
      console.log(`LLM 进度：${doneBatches}/${batches.length} 批`);
    }
    return results;
  });

  const confirmed: ConfirmedPost[] = [];
  batchResults.forEach((results, batchIdx) => {
    const batch = batches[batchIdx];
    for (const r of results) {
      const candidate = batch[r.index];
      if (!candidate || !r.isSecondHand || !r.itemName) continue;
      confirmed.push({
        candidate,
        itemName: r.itemName,
        sellingType: r.sellingType ?? '出售',
        priceCent: r.priceYuan === null ? null : Math.round(r.priceYuan * 100),
        postType: r.postType ?? '其他',
      });
    }
  });

  console.log(`\nLLM 判断完成：命中二手帖 ${confirmed.length} 条`);

  if (DRY_RUN) {
    console.log('--- dry-run，不写数据库 ---');
    for (const p of confirmed) {
      console.log(
        `[${p.sellingType}] ${p.itemName} | ${p.postType} | ` +
        `${p.priceCent === null ? '面议' : (p.priceCent / 100).toFixed(2) + '元'} | ` +
        `${p.candidate.nickname}(${p.candidate.uin}) | ${p.candidate.time}`,
      );
      console.log(`    原文：${p.candidate.text.replace(/\n/g, ' / ')}`);
    }
    return;
  }

  let inserted = 0;
  let duplicated = 0;
  for (const post of confirmed) {
    try {
      const result = await insertPost(post);
      if (result === 'inserted') inserted++;
      else duplicated++;
    } catch (error) {
      console.error(`入库失败（消息 id=${post.candidate.id}）：`, error);
    }
  }
  console.log(
    `入库完成：新增 ${inserted} 条，跳过重复 ${duplicated} 条，共处理 ${confirmed.length} 条`,
  );
}

main()
  .catch((error) => {
    console.error('脚本执行失败：', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
