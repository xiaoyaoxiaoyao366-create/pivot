/**
 * 定时从 qq-chat-exporter（下面简称 QCE，用来从 QQ 拉群聊的服务）做增量同步。
 *
 * 一整轮的数据走向：
 * 拉群消息 → qce-client 的 normalizeMessage 整理成导入格式
 * → import-second-hand 的 processExportData 判断是不是二手帖并入库。
 *
 * 游标：lastRunAt 记的是「上一轮实际看到的最新消息时间」，写在 qce-exports/sync-state.json。
 * 有消息就跟这批最晚一条走，没有才拨到 now。失败、或者机器人不在线，都不改 lastRunAt，
 * 下一轮会从旧时间重拉。重复消息靠导入管道去重，不会因为重拉而插两遍。
 *
 * 进程启动时 instrumentation 会调 startQceIngest；管理页的「立即拉取」调 runQceSyncNow。
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  fetchSystemInfo,
  fetchAllGroups,
  fetchGroupMessages,
  fetchGroupMembers,
  memberDisplayName,
  normalizeMessage,
  type QceGroupMember,
} from './qce-client';
import { processExportData, fillPlaceholderNickname } from './import-second-hand';
import { fetchSyncGroups } from './dal/qce-sync-groups';

/**
 * 增量游标 + 上一轮摘要写在这个 JSON 文件里。
 * lastRunAt：上一轮成功拉到的时间，下一轮从这里接着拉。
 * last：给管理页看的摘要（成功/失败、拉了多少条）。失败时只更新 last，不改 lastRunAt。
 */
const STATE_FILE = path.join(process.cwd(), 'qce-exports', 'sync-state.json');
const DEFAULT_INTERVAL_MS = 5 * 60 * 1000;
const DEFAULT_LOOKBACK_MS = 24 * 60 * 60 * 1000;

// ponytail: 进程内一把锁，多实例会并行；要跨进程互斥得换文件锁/DB。
// 人话：现在只在当前 Node 进程里记「正在跑」。开两个 Next 会各跑各的、抢着同步。
let running = false;

export interface QceSyncGroupStat {
  groupCode: string;
  groupName: string;
  messageCount: number;
}

export interface QceLastSync {
  finishedAt: number;
  ok: boolean;
  message: string;
  groups: QceSyncGroupStat[];
  messageCount: number;
  inserted: number;
}

interface SyncState {
  lastRunAt: number | null;
  running: boolean;
  last: QceLastSync | null;
}

function readState(): SyncState {
  try {
    const raw = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    const lastRunAt = Number(raw?.lastRunAt);
    return {
      lastRunAt: Number.isFinite(lastRunAt) && lastRunAt > 0 ? lastRunAt : null,
      running: raw?.running === true,
      last: raw?.last ?? null,
    };
  } catch {
    return { lastRunAt: null, running: false, last: null };
  }
}

function writeState(patch: Partial<SyncState>) {
  const prev = readState();
  const next: SyncState = {
    lastRunAt: patch.lastRunAt !== undefined ? patch.lastRunAt : prev.lastRunAt,
    running: patch.running !== undefined ? patch.running : prev.running,
    last: patch.last !== undefined ? patch.last : prev.last,
  };
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(next), 'utf-8');
}

/**
 * 管理页轮询：内存里的锁或文件里记的 running 任一为真，都算正在跑。
 * 这样页面不会在上一轮还没写完时以为闲着，又点一次「立即拉取」。
 */
export function getQceSyncStatus(): { running: boolean; last: QceLastSync | null } {
  const state = readState();
  return { running: running || state.running, last: state.last };
}

/**
 * 决定本轮拉哪些群。按下面顺序，命中就停：
 *
 * 1. 数据库白名单表 qce_sync_groups（管理员在「项目管理」页勾选保存的）。
 *    表里至少有一行才算「已经配置过」。
 * 2. 表不存在（还没跑迁移）或一行都没有，再看环境变量 QCE_SYNC_GROUPS（逗号分隔的群号）。
 *    表空也继续往下看，是为了避免管理员清空白名单后，程序误以为「一个群都不拉」。
 * 3. 环境变量也空，就拉机器人加过的全部群。全群会把每条消息都送给大模型判断，费用较高。
 */
async function configuredGroups(): Promise<{ groupCode: string; groupName: string }[]> {
  const fromDb = await fetchSyncGroups();
  if (fromDb !== null && fromDb.length > 0) {
    return fromDb.map((g) => ({ groupCode: g.groupCode, groupName: g.groupName }));
  }
  const fromEnv = (process.env.QCE_SYNC_GROUPS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv.length > 0) {
    return fromEnv.map((groupCode) => ({ groupCode, groupName: '' }));
  }
  const groups = await fetchAllGroups();
  console.warn('[QCE] 未配置同步群（数据库与环境变量均为空），本轮拉全部群（LLM 费用较高）');
  return groups.map((g) => ({ groupCode: String(g.groupCode), groupName: g.groupName ?? '' }));
}

/**
 * 用群成员资料，去改已经入库用户的占位昵称。
 * 占位昵称就是导入时还不知道真名、先写成 qq_123456 的那种。
 * 这里只改已有用户（UPDATE），库里没有这个 QQ 号就跳过，不会新建账号。
 * 和导入管道的 findOrCreateUser 不同：那条没有这个人会建号。
 */
async function backfillNicknamesFromGroups(targets: { groupCode: string }[]) {
  let updated = 0;
  for (const t of targets) {
    try {
      const members = await fetchGroupMembers(t.groupCode);
      // ponytail: 每群全量拉成员再逐个 UPDATE，人多时慢；以后可按已入库 qq_ 用户反查。
      // 人话：现在是把群里所有成员都拉下来，再对着数据库一个个改名字，群大人多就会慢。
      for (const m of members) {
        const rec = m as QceGroupMember & { memberUin?: string | number };
        const uin = String(rec.uin ?? rec.memberUin ?? '');
        const name = memberDisplayName(rec);
        if (uin && name) updated += await fillPlaceholderNickname(uin, name);
      }
    } catch (err) {
      console.warn(`[QCE] 拉群成员失败 ${t.groupCode}，跳过昵称回填：`, err);
    }
  }
  if (updated > 0) {
    console.log(`[QCE] 已把 ${updated} 个入库用户的占位昵称改成群名片/QQ 昵称`);
  } else {
    console.log('[QCE] 昵称回填结束，没有需要更新的用户');
  }
}

function finishLast(
  last: QceLastSync,
  extra: Partial<SyncState> = {},
): { ok: boolean; message: string; last: QceLastSync } {
  writeState({ last, ...extra });
  return { ok: last.ok, message: last.message, last };
}

/**
 * 整轮成功后的游标。有消息就推到本轮实际看到的最新 msgTime，没有才用 now。
 * 不能无条件写成 Date.now()：拉取若返回过期/缓存的旧消息，用 now 会把中间真正的新聊天跳过去，再也拉不到。
 * 人话：游标跟着「这批里最晚那条消息」走；这批是空的，才把针拨到现在。
 */
export function nextSyncCursor(now: number, messageTimesMs: number[]): number {
  const times = messageTimesMs.filter((t) => Number.isFinite(t) && t > 0 && t <= now);
  if (times.length === 0) return now;
  return Math.max(...times);
}

/**
 * 立刻跑一轮增量同步。定时器和管理页的「立即拉取」都走这里。
 *
 * 单飞：上一轮还没结束就拒绝，同时只允许一轮。
 * 不然两拨请求会抢着写游标、把同一批消息重复送给大模型。
 *
 * 失败不推进 lastRunAt（见下面 catch）：游标停在失败前，下轮从旧时间重拉。
 */
export async function runQceSyncNow(): Promise<{ ok: boolean; message: string; last: QceLastSync | null }> {
  if (running) {
    return { ok: false, message: '上一轮尚未结束，请稍后再试', last: readState().last };
  }
  running = true;
  writeState({ running: true });
  try {
    return await syncOnce();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[QCE] 同步失败，保留旧游标，下轮重试：', err);
    // finishLast 不带 lastRunAt，游标停在失败前，避免「拉到一半失败却把时间推走、漏掉消息」
    return finishLast({
      finishedAt: Date.now(),
      ok: false,
      message: `同步失败：${message}`,
      groups: [],
      messageCount: 0,
      inserted: 0,
    });
  } finally {
    running = false;
    writeState({ running: false });
  }
}

async function syncOnce(): Promise<{ ok: boolean; message: string; last: QceLastSync }> {
  const info = await fetchSystemInfo();
  if (info.online === false) {
    console.log('[QCE] 不在线，本轮跳过');
    // 不当成功，游标不动：机器人过一会儿上线，下轮还是拉同一段窗口，不会漏。
    return finishLast({
      finishedAt: Date.now(),
      ok: false,
      message: 'QCE 不在线，本轮跳过',
      groups: [],
      messageCount: 0,
      inserted: 0,
    });
  }

  const now = Date.now();
  // 第一次跑没有游标：默认往回看 24 小时（可用环境变量 QCE_SYNC_LOOKBACK_MS 改）。
  // 之后每轮从 lastRunAt 拉到现在。
  const lastRunAt =
    readState().lastRunAt ?? now - Number(process.env.QCE_SYNC_LOOKBACK_MS ?? DEFAULT_LOOKBACK_MS);

  const targets = await configuredGroups();
  await backfillNicknamesFromGroups(targets);
  const groupStats: QceSyncGroupStat[] = [];
  const messages: Record<string, unknown>[] = [];

  for (const target of targets) {
    const raw = await fetchGroupMessages(target.groupCode, lastRunAt, now);
    let count = 0;
    for (const m of raw) {
      const normalized = normalizeMessage(m);
      if (normalized) {
        messages.push(normalized);
        count++;
      }
    }
    groupStats.push({ ...target, messageCount: count });
  }

  console.log(
    `[QCE] 窗口 ${new Date(lastRunAt).toISOString()} ~ ${new Date(now).toISOString()}，` +
      `群 ${targets.length} 个，归一化消息 ${messages.length} 条`,
  );

  let inserted = 0;
  if (messages.length > 0) {
    const result = await processExportData({ messages });
    inserted = result.inserted;
  }

  const messageTimes = messages.map((m) => new Date(String(m.time ?? '')).getTime());
  const cursor = nextSyncCursor(now, messageTimes);

  // 整轮成功才推进游标；上面任何 throw（含 LLM 失败）都不会走到这里
  return finishLast(
    {
      finishedAt: now,
      ok: true,
      message: `已拉取：${targets.length} 个群，${messages.length} 条消息，新增 ${inserted} 条二手帖`,
      groups: groupStats,
      messageCount: messages.length,
      inserted,
    },
    { lastRunAt: cursor },
  );
}

/**
 * 进程启动时先跑一轮，然后按 QCE_SYNC_INTERVAL_MS（默认 5 分钟）重复。
 * 上一轮还没结束时，新的触发会被单飞锁拒绝，不会叠两轮。
 */
export function startQceIngest() {
  const intervalMs = Number(process.env.QCE_SYNC_INTERVAL_MS ?? DEFAULT_INTERVAL_MS);

  const tick = async () => {
    const result = await runQceSyncNow();
    if (!result.ok && result.message.includes('尚未结束')) {
      console.log('[QCE]', result.message);
    }
  };

  void tick();
  setInterval(tick, intervalMs);
  console.log(`[QCE] 定时同步已启动，每 ${Math.round(intervalMs / 60000)} 分钟一轮`);
}
