/**
 * 二手帖导入管道：预过滤 → 去重 → 大模型抽取 → 建用户 → 入库。
 *
 * 供命令行脚本（scripts/import-second-hand.ts）和定时同步（qce-ingest）共用。
 * 上游送来的是整理过的导出 JSON（普通文字 type:text，合并转发 type:forward）。
 * 本模块不读 process.argv，也不关掉数据库连接池；连接池生命周期由调用方负责。
 */

import crypto from 'node:crypto';
import OpenAI from 'openai';
import bcrypt from 'bcryptjs';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from './db';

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

interface Candidate {
  id: string;
  uin: string;
  nickname: string;
  time: string;
  text: string;
}

/** 提取一条叶子消息中的纯文字（reply / image / video / forward 跳过） */
function extractLeafText(msg: any): string {
  const parts: string[] = [];
  for (const el of msg?.content?.elements ?? []) {
    if (el.type === 'text' && typeof el.data?.text === 'string') {
      parts.push(el.data.text.trim());
    }
  }
  return parts.filter(Boolean).join('\n');
}

/**
 * 递归展开一条消息：遇到合并转发（type:forward）就拆 data.messages 再走。
 * 作者在 collectCandidatesFromData 里定死为最外层发送者，递归不换人
 * （转发里「乙说…」仍算甲发的帖，因为是甲点的转发）。
 *
 * data.messages 有两种来源，下游当同样的叶子处理：
 * - 有完整子消息列表（records）时：里面是真消息，带 QQ 号和时间；
 * - 没有时：只是卡片预览伪装的叶子，没有真实 QQ 号。
 * 作者始终用外层的，所以第二种也不影响署名。
 */
function expandMessage(
  msg: any,
  author: { uin: string; nickname: string; time: string },
  candidates: Candidate[],
  counters: { droppedNoText: number },
): void {
  const forwardEl = msg.content?.elements?.find((el: any) => el.type === 'forward');
  if (forwardEl) {
    const subs = forwardEl.data?.messages ?? [];
    if (subs.length === 0) {
      counters.droppedNoText++;
      return;
    }
    // 子消息继续拆；author 原样往下传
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

/**
 * 把一份导出 JSON 收成「可能是二手帖」的候选列表。
 * 系统消息丢掉；每条用最外层发送者当作者，再交给 expandMessage 拆转发。
 * 发送者的 uin 就是 QQ 号；没有 QQ 号的消息无法建用户，直接丢掉。
 */
export function collectCandidatesFromData(data: { messages?: any[] }): Candidate[] {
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

// ---------- 2. 大模型批量判断与抽取 ----------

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

function parseLlmResults(raw: string | null | undefined): LlmResult[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const arr = parsed.results ?? parsed;
    if (!Array.isArray(arr)) return null;
    return arr
      .filter((r: any) => typeof r?.index === 'number')
      .map((r: any) => ({
        index: r.index,
        isSecondHand: r.isSecondHand === true,
        itemName: typeof r.itemName === 'string' && r.itemName.trim() ? r.itemName.trim() : null,
        sellingType: r.sellingType === '求购' || r.sellingType === '出售' ? r.sellingType : null,
        priceYuan:
          typeof r.priceYuan === 'number' && Number.isFinite(r.priceYuan) && r.priceYuan >= 0
            ? r.priceYuan
            : null,
        postType: POST_TYPES.includes(r.postType) ? r.postType : null,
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

/** 把一批消息送给大模型判断是不是二手帖；整批失败重试一次，再失败就降级成逐条调用。 */
async function classifyBatch(openai: OpenAI, batch: Candidate[]): Promise<LlmResult[]> {
  const payload = batch.map((c, i) => ({ localIndex: i, text: c.text }));

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await callLlm(openai, buildUserContent(payload));
      const results = parseLlmResults(raw);
      if (results && (results.length > 0 || batch.length === 0)) return results;
      console.warn(`批次解析失败（第 ${attempt + 1} 次），${attempt === 0 ? '重试' : '降级逐条处理'}`);
    } catch (error) {
      console.warn(`批次调用失败（第 ${attempt + 1} 次）：`, error);
    }
  }

  if (batch.length === 1) {
    throw new Error('LLM 分类失败');
  }
  const settled = await Promise.all(
    batch.map(async (c, i) => {
      try {
        const raw = await callLlm(openai, buildUserContent([{ localIndex: i, text: c.text }]));
        const parsed = parseLlmResults(raw);
        return parsed && parsed.length > 0 ? parsed : null;
      } catch {
        return null;
      }
    }),
  );
  // 任一条失败就整批抛错：ingest 不推进游标，下轮重拉；已入库靠 source_msg_id 去重。
  if (settled.some((r) => r === null)) {
    throw new Error('LLM 分类失败');
  }
  return settled.flatMap((r) => r ?? []);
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

/** 查出库中已有的来源消息 id，预处理去重用：已经入库的消息不再送给大模型。 */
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
 * 2. 去掉同一批内的重复消息 id
 * 3. 同用户 24h 内正文完全相同只留第一条（只扫本批，不查库里的旧正文）
 */
function dedupeCandidates(candidates: Candidate[], existingIds: Set<string>): Candidate[] {
  const seenIds = new Set<string>();
  /** key = QQ号 + 正文 → 已经留下的那些消息的时间戳，用来判断 24 小时内是否重复 */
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
    `预处理去重：跳过已入库 ${droppedExisting} 条，批内重复 id ${droppedInFile} 条，同用户24h内相同正文 ${droppedSameContent} 条，剩余 ${fresh.length} 条送 LLM`,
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

function isPlaceholderNickname(nickname: string | null | undefined, uin: string): boolean {
  const n = (nickname ?? '').trim();
  if (!n) return true;
  return n === `qq_${uin}` || n === uin;
}

function realNickname(nickname: string, uin: string): string {
  const n = nickname.trim();
  if (!n || isPlaceholderNickname(n, uin)) return '';
  return n;
}

/**
 * 导入建帖用：按 QQ 号查用户，没有就新建。
 * 登录名仍是 qq_{QQ号}。展示昵称只用消息或群成员里的真名；
 * 已有用户若昵称是空、或还是 qq_123456 这种占位，就改成真名。
 * 库里没有这个 QQ 号会 INSERT 一条用户。
 * 对比 fillPlaceholderNickname：那条只改已有用户的占位昵称，绝不新建账号。
 */
export async function findOrCreateUser(uin: string, nickname: string): Promise<number> {
  const qqUsername = `qq_${uin}`;
  const nick = realNickname(nickname, uin);

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, nickname FROM users WHERE user_qq_number = ? OR username = ? OR username = ? LIMIT 1',
    [uin, uin, qqUsername],
  );
  if (rows.length > 0) {
    const id = rows[0].id as number;
    userIdCache.set(uin, id);
    if (nick && isPlaceholderNickname(rows[0].nickname, uin)) {
      await pool.query('UPDATE users SET nickname = ? WHERE id = ?', [nick, id]);
    }
    return id;
  }

  const placeholderPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (username, password, nickname, user_qq_number, user_group, create_time) VALUES (?, ?, ?, ?, 'normal', ?)",
    [qqUsername, placeholderPassword, nick, uin, new Date()],
  );
  userIdCache.set(uin, result.insertId);
  console.log(`新建用户：${qqUsername}（昵称：${nick || '(暂无)'}，id=${result.insertId}）`);
  return result.insertId;
}

/**
 * 只改已有用户的占位昵称，不新建账号。
 * 占位昵称 = 导入时还不知道真名、先写成 qq_123456 或空的那种。
 * 定时同步拉群成员名单时用这条；库里没有这个 QQ 号就跳过（affectedRows = 0）。
 */
export async function fillPlaceholderNickname(uin: string, nickname: string): Promise<number> {
  const nick = realNickname(nickname, uin);
  if (!nick) return 0;
  const qqUsername = `qq_${uin}`;
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE users SET nickname = ?
     WHERE (user_qq_number = ? OR username = ? OR username = ?)
       AND (nickname IS NULL OR nickname = '' OR nickname = ? OR nickname = ?)`,
    [nick, uin, uin, qqUsername, qqUsername, uin],
  );
  return result.affectedRows;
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

export interface ProcessExportOptions {
  dryRun?: boolean;
}

/**
 * 处理一份导出格式的数据：预过滤 → 去重 → 大模型判断 → 入库。
 * dryRun 时只打印，不写库。
 * 去重前会按发送者昵称回填用户：已经入库的旧消息，也能把 qq_ 占位名改成真名。
 */
export async function processExportData(
  data: { messages?: any[] },
  options: ProcessExportOptions = {},
): Promise<{ inserted: number; duplicated: number; confirmed: number }> {
  const candidates = collectCandidatesFromData(data);
  // 去重前就按发送者昵称回填用户：已经入库的旧消息，也能把 qq_123456 占位名改成真名。
  const seenUin = new Set<string>();
  for (const c of candidates) {
    if (!c.uin || seenUin.has(c.uin)) continue;
    seenUin.add(c.uin);
    if (realNickname(c.nickname, c.uin)) {
      await findOrCreateUser(c.uin, c.nickname);
    }
  }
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

  if (options.dryRun) {
    console.log('--- dry-run，不写数据库 ---');
    for (const p of confirmed) {
      console.log(
        `[${p.sellingType}] ${p.itemName} | ${p.postType} | ` +
        `${p.priceCent === null ? '面议' : (p.priceCent / 100).toFixed(2) + '元'} | ` +
        `${p.candidate.nickname}(${p.candidate.uin}) | ${p.candidate.time}`,
      );
      console.log(`    原文：${p.candidate.text.replace(/\n/g, ' / ')}`);
    }
    return { inserted: 0, duplicated: 0, confirmed: confirmed.length };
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
  return { inserted, duplicated, confirmed: confirmed.length };
}
