/**
 * 对接 qq-chat-exporter（下面简称 QCE）的 HTTP 客户端，并把消息整理成导入脚本能读的格式。
 *
 * QCE 是跑在旁边的一个服务，专门从 QQ 拉群聊记录。本文件只做两件事，不入库：
 * 1. 按群号、时间窗口去 QCE 的 HTTP 接口拉原始消息；
 * 2. 把新版 QQ 客户端内部格式（常叫 NTQQ）转成导入管道认识的 JSON：
 *    普通文字是 `{ type: 'text', data }`，合并转发是 `{ type: 'forward', data }`。
 * 转完之后交给 import-second-hand 去判断是不是二手帖、再写入数据库。
 *
 * 访问令牌从 QCE 容器里的 security.json 拷到环境变量 QCE_ACCESS_TOKEN。
 *
 * 合并转发有一个硬限制，读后面的函数之前先看懂这段：
 * 你在手机上点开那张「聊天记录」卡片，能看到转发里的全部子消息。
 * 但这套 HTTP 接口 `/api/messages/fetch` 几乎不给完整子消息列表
 * （字段名叫 records，相当于点进去之后的那些，经常是空数组），
 * 只给卡片外壳上那四五行预览。外壳有两种写法：XML 和 ark，都是手机里那张卡片。
 * 预览里的 `[图片]` 会被丢掉；如果卖货的字写在卡片截断之后，这里就吃不到，帖子会漏。
 * 完整内容要调 getMultiMsg，这套 HTTP 没暴露。哪天 QCE 接上了，改 forwardElement 优先拉真消息。
 */

const BASE_URL = () => (process.env.QCE_BASE_URL ?? 'http://127.0.0.1:40653').replace(/\/$/, '');
const TOKEN = () => (process.env.QCE_ACCESS_TOKEN ?? '').trim();

interface QceResponse<T> {
  success?: boolean;
  code?: number;
  data?: T;
  error?: { message?: string };
}

/**
 * 真正发 HTTP 请求的内部函数。
 * 把访问令牌同时放在网址参数、Authorization 头、X-Access-Token 头里，
 * 因为 QCE 容器两种写法都认。成功返回接口里的 data；失败抛错，让调用方决定要不要重试。
 */
async function qceFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = TOKEN();
  const url = new URL(path, BASE_URL());
  if (token) url.searchParams.set('token', token);

  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token
        ? { Authorization: `Bearer ${token}`, 'X-Access-Token': token }
        : {}),
      ...init?.headers,
    },
  });
  const body = (await res.json().catch(() => ({}))) as QceResponse<T>;
  if (!res.ok || body.success === false) {
    throw new Error(body.error?.message ?? `QCE HTTP ${res.status}`);
  }
  return (body.data ?? body) as T;
}

export interface QceSystemInfo {
  online?: boolean;
  selfUin?: string | number;
  selfNick?: string;
}

/**
 * 问 QCE：机器人现在在不在线、自己的 QQ 号是多少。
 * 真实字段藏在 napcat.selfInfo 里；有的版本也会在外层再平铺一份，所以两边都读。
 * 定时同步用这个决定本轮要不要跳过（不在线就不动游标，下轮再试）。
 */
export async function fetchSystemInfo(): Promise<QceSystemInfo> {
  const data = await qceFetch<any>('/api/system/info');
  const napcat = data?.napcat ?? {};
  const self = napcat.selfInfo ?? {};
  return {
    online: napcat.online === true || data?.online === true,
    selfUin: self.uin ?? data?.selfUin,
    selfNick: self.nick ?? data?.selfNick,
  };
}

export interface QceGroup {
  groupCode: string | number;
  groupName?: string;
}

/**
 * 拉这个机器人加过的全部群。接口如果分页就一页页翻完。
 * 返回字段名见过 groups 和 list 两种，都当列表用。
 * 管理页的群勾选、以及白名单没配时的「拉全部群」，都走这里。
 */
export async function fetchAllGroups(): Promise<QceGroup[]> {
  const groups: QceGroup[] = [];
  let page = 1;
  for (;;) {
    const data = await qceFetch<{
      groups?: QceGroup[];
      list?: QceGroup[];
      hasNext?: boolean;
      totalPages?: number;
    }>(`/api/groups?page=${page}&limit=200`);
    const batch = data.groups ?? data.list ?? [];
    groups.push(...batch);
    const more =
      data.hasNext === true ||
      (typeof data.totalPages === 'number' && page < data.totalPages);
    if (!more || batch.length === 0) break;
    page++;
  }
  return groups;
}

interface FetchMessagesResult {
  messages: unknown[];
  hasNext?: boolean;
  totalPages?: number;
}

/**
 * 按群号 + 毫秒时间窗去拉原始消息（还是新版 QQ 内部格式，没整理）。
 * chatType 2 表示群聊。分页翻完再返回。
 * 合并转发里的完整子消息列表（records）经常是空的，后面 normalizeMessage 只能退回卡片预览。
 */
export async function fetchGroupMessages(
  groupCode: string,
  startTimeMs: number,
  endTimeMs: number,
): Promise<unknown[]> {
  const messages: unknown[] = [];
  let page = 1;
  const startTime = toMillis(startTimeMs);
  const endTime = toMillis(endTimeMs);
  for (;;) {
    const data = await qceFetch<FetchMessagesResult>('/api/messages/fetch', {
      method: 'POST',
      body: JSON.stringify({
        peer: { chatType: 2, peerUid: groupCode },
        filter: { startTime, endTime },
        // QCE 默认把同群+时间窗缓存 10 分钟；增量同步每次窗口都不同，
        // 但仍可能撞上上一轮未过期的条目，必须绕过。
        forceRefresh: true,
        page,
        limit: 200,
      }),
    });
    messages.push(...(data.messages ?? []));
    const more =
      data.hasNext === true ||
      (typeof data.totalPages === 'number' && page < data.totalPages);
    if (!more) break;
    page++;
  }
  return messages;
}

export interface QceGroupMember {
  uin?: string | number;
  cardName?: string;
  card?: string;
  nick?: string;
  nickName?: string;
}

/**
 * 拉这个群的成员名单。返回可能是数组，也可能包在 members / list 里。
 * 定时同步用它来改已经入库用户的占位昵称（导入时还不知道真名、先写成 qq_123456 的那种）。
 * 库里没有这个 QQ 号就跳过，不会给陌生人建号。
 */
export async function fetchGroupMembers(groupCode: string): Promise<QceGroupMember[]> {
  const data = await qceFetch<QceGroupMember[] | { members?: QceGroupMember[]; list?: QceGroupMember[] }>(
    `/api/groups/${encodeURIComponent(groupCode)}/members`,
  );
  if (Array.isArray(data)) return data;
  return data.members ?? data.list ?? [];
}

/**
 * 从一条成员资料里挑给人看的名字：群名片优先，其次 QQ 昵称。
 * 空字符串和 qq_123 这种占位不当真名。
 */
export function memberDisplayName(m: QceGroupMember): string {
  return pickName(m.cardName, m.card, m.nick, m.nickName);
}

/** 新版 QQ 的 msgTime 有时是秒、有时是毫秒。小于 1e12 的当秒乘 1000，统一成毫秒。 */
function toMillis(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return NaN;
  return n < 1e12 ? n * 1000 : n;
}

/**
 * 按顺序试一串名字，取第一个像真名的。
 * 空串和 qq_ 开头的占位昵称跳过——那是导入时临时填的，不是用户自己的名字。
 */
function pickName(...vals: unknown[]): string {
  for (const v of vals) {
    if (typeof v !== 'string') continue;
    const s = v.trim();
    if (s && !/^qq_\d+$/i.test(s)) return s;
  }
  return '';
}

/** 从一条原始消息上取发送者展示名：群名片优先，其次备注，再次 QQ 昵称。 */
function senderDisplayName(raw: any): string {
  return pickName(
    raw.sendMemberName,
    raw.sendRemarkName,
    raw.sendNickName,
    raw.senderNick,
    raw.nick,
    raw.nickName,
  );
}

/** 合并转发最多拆 3 层，避免群里互相转发把递归栈打爆。 */
const MAX_FORWARD_DEPTH = 3;

/** 卡片 XML 里会有 &#x...; 这种实体，解码成正常人能看的字，给预览行用。 */
function decodeXmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 整段都是 [图片][视频] 这类括号占位，没有可入库的正文，后面会丢掉。 */
function isMediaPlaceholder(text: string): boolean {
  return /^(?:\[[^\]]+\]\s*)+$/.test(text);
}

/**
 * 从卡片 XML 里抽出预览行（手机里那张「聊天记录」卡片上能看见的那四五行）。
 * size=26 是正文预览；size=34 是「xxx的聊天记录」标题，丢掉。
 */
function previewLinesFromXml(xml: string): string[] {
  const lines: string[] = [];
  const re = /<title\b([^>]*)>([\s\S]*?)<\/title>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    if (/size="34"/.test(m[1])) continue;
    const text = decodeXmlEntities(m[2]).replace(/<[^>]+>/g, '').trim();
    if (text) lines.push(text);
  }
  return lines;
}

/**
 * ark 是另一种卡片外壳（一段 JSON，app=com.tencent.multimsg），和 XML 干同一件事。
 * news[].text 才是预览行。解析失败或不是合并转发卡片就返回 null。
 */
function previewLinesFromArk(bytesData: unknown): { resId: string; lines: string[] } | null {
  if (typeof bytesData !== 'string' || !bytesData.trim()) return null;
  try {
    const json = JSON.parse(bytesData);
    if (json?.app !== 'com.tencent.multimsg') return null;
    const detail = json.meta?.detail ?? {};
    const news = Array.isArray(detail.news) ? detail.news : [];
    return {
      resId: typeof detail.resid === 'string' ? detail.resid : '',
      lines: news
        .map((n: { text?: unknown }) => (typeof n?.text === 'string' ? n.text.trim() : ''))
        .filter(Boolean),
    };
  } catch {
    return null;
  }
}

/**
 * 把卡片上那几行预览伪装成一条条叶子消息，好让后面的 expandMessage 当普通文字拆。
 * 会剥掉「昵称: 」前缀，丢掉纯 [图片] 行。
 * 这些叶子没有真实 QQ 号和时间——卡片预览上就没有这些，下游会用外层转发人当作者。
 */
function textLeavesFromPreview(outerId: string, lines: string[]): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  lines.forEach((line, i) => {
    const text = line.replace(/^[^:]+:\s*/, '').trim();
    if (!text || isMediaPlaceholder(text)) return;
    out.push({
      id: `${outerId}:${i}`,
      time: '',
      sender: { uin: '', name: '' },
      content: { elements: [{ type: 'text', data: { text } }] },
    });
  });
  return out;
}

/**
 * 如果原始消息带了完整子消息列表（records，相当于你点进转发后看到的那些），
 * 就递归整理成导入格式。`/api/messages/fetch` 里这数组经常是空的。
 */
function innerFromRecords(raw: any, depth: number): Record<string, unknown>[] {
  if (depth >= MAX_FORWARD_DEPTH) return [];
  const records = Array.isArray(raw?.records) ? raw.records : [];
  const out: Record<string, unknown>[] = [];
  for (const rec of records) {
    const n = normalizeMessage(rec, depth + 1);
    if (n) out.push(n);
  }
  return out;
}

/**
 * 拼一条 `{ type: 'forward', data: { resId, messages } }`。
 * 优先用 records 里的真子消息（点开转发能看到的全部内容）；
 * 没有就退回 XML / ark 卡片上那几行预览。
 */
function forwardElement(
  raw: any,
  resId: string,
  previewLines: string[],
  depth: number,
): Record<string, unknown> {
  let messages = innerFromRecords(raw, depth);
  // ponytail: /api/messages/fetch 的 records 经常是空数组，只能吃到卡片 XML/ark 预览；
  // 完整子消息要 getMultiMsg，HTTP 没暴露。QCE 一旦接上，改这里优先拉真消息。
  // 人话：手机点开能看全文，接口只给卡片上那四五行；[图片] 会被丢掉；
  // 卖货字如果写在预览截断之后，这轮同步就会漏掉这条帖。
  if (messages.length === 0) {
    messages = textLeavesFromPreview(raw.msgId != null ? String(raw.msgId) : '', previewLines);
  }
  return { type: 'forward', data: { resId, messages } };
}

/**
 * 本文件最重要的出口：把 QCE 接口返回的一条原始消息，整理成导入脚本认识的结构。
 *
 * 输入是新版 QQ 内部字段，例如：
 * - textElement.content：普通文字
 * - multiForwardMsgElement：合并转发（常见是 XML 卡片）
 * - arkElement.bytesData：另一种转发卡片外壳
 * - records：点进转发后的完整子消息（fetch 接口里经常是空的）
 *
 * 输出是 `{ id, time, sender, content.elements }`，
 * element 只有 `type: 'text'` 或 `type: 'forward'`。
 * 下游 import-second-hand 的 expandMessage 再把 forward 拆成候选帖。
 *
 * records 挂在整条原始消息上，不在单个 element 里，所以转发给 forwardElement 的是整条 raw。
 */
export function normalizeMessage(raw: any, depth = 0): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const elements: Array<Record<string, unknown>> = [];
  for (const el of raw.elements ?? []) {
    // 普通文字：直接收进 type:text
    const text = el?.textElement?.content;
    if (typeof text === 'string' && text.trim()) {
      elements.push({ type: 'text', data: { text } });
      continue;
    }
    // 合并转发：最常见的是 XML 卡片。records 空时只能吃这些预览行。
    const mf = el?.multiForwardMsgElement;
    if (mf && typeof mf === 'object') {
      const xml = typeof mf.xmlContent === 'string' ? mf.xmlContent : '';
      elements.push(
        forwardElement(raw, typeof mf.resId === 'string' ? mf.resId : '', previewLinesFromXml(xml), depth),
      );
      continue;
    }
    // 合并转发的另一种外壳：ark JSON 卡片，同样经常只有预览。
    const ark = previewLinesFromArk(el?.arkElement?.bytesData);
    if (ark) {
      elements.push(forwardElement(raw, ark.resId, ark.lines, depth));
    }
  }
  const ms = toMillis(raw.msgTime);
  return {
    id: raw.msgId != null ? String(raw.msgId) : '',
    time: Number.isNaN(ms) ? '' : new Date(ms).toISOString(),
    system: raw.msgType === 5,
    sender: {
      uin: raw.senderUin != null ? String(raw.senderUin) : '',
      name: senderDisplayName(raw),
    },
    content: { elements },
  };
}
