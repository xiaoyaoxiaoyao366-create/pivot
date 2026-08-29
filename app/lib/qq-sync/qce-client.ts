import type { QceMessage } from './types';

/**
 * QCE（qq-chat-exporter）Rust API 服务器的极简客户端。
 * 插件随 NapCat 运行并监听 http://127.0.0.1:40653，
 * 认证方式为 Authorization: Bearer <accessToken>（或 X-Access-Token 头）。
 * API 形状参考 qce-v4-tool 的 types/api.ts。
 */

const QCE_BASE_URL = (process.env.QCE_BASE_URL || 'http://127.0.0.1:40653').replace(/\/$/, '');
const QCE_ACCESS_TOKEN = process.env.QCE_ACCESS_TOKEN || '';

interface QceApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { type: string; message: string };
}

export interface QceSystemInfo {
  napcat?: {
    online?: boolean;
    selfInfo?: { uin?: string; nick?: string };
  };
}

export interface QceGroup {
  groupCode: string;
  groupName: string;
  memberCount?: number;
}

async function qceRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (!QCE_ACCESS_TOKEN) {
    throw new Error('未配置 QCE_ACCESS_TOKEN，请在 .env.local 中填写访问令牌');
  }
  const response = await fetch(`${QCE_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${QCE_ACCESS_TOKEN}`,
      'X-Access-Token': QCE_ACCESS_TOKEN,
      'X-Request-ID': `qqsync_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(60_000),
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error('QCE 访问令牌无效或已过期（HTTP ' + response.status + '）');
  }
  const body = (await response.json()) as QceApiResponse<T>;
  if (!response.ok || !body.success) {
    throw new Error(body.error?.message || `QCE 请求失败（HTTP ${response.status}）`);
  }
  return body.data as T;
}

/** 登录状态：napcat.online 为 false 或请求失败时视为未登录 */
export async function getQceLoginStatus(): Promise<{ online: boolean; uin?: string }> {
  const info = await qceRequest<QceSystemInfo>('/api/system/info');
  return {
    online: Boolean(info.napcat?.online),
    uin: info.napcat?.selfInfo?.uin,
  };
}

/** 分页拉取全部群聊列表 */
export async function fetchAllGroups(): Promise<QceGroup[]> {
  const groups: QceGroup[] = [];
  let page = 1;
  for (; ;) {
    const data = await qceRequest<{
      groups: QceGroup[];
      hasNext: boolean;
      totalCount: number;
    }>(`/api/groups?page=${page}&limit=200`);
    groups.push(...(data.groups ?? []));
    if (!data.hasNext) break;
    page += 1;
    if (page > 50) break; // 防御：最多 50 页
  }
  return groups;
}

/** QCE /api/messages/fetch 返回的原始 NTQQ 消息记录（宽容处理） */
interface RawNtqqMessage {
  msgId?: string;
  /** 秒级时间戳（字符串） */
  msgTime?: string | number;
  msgType?: number;
  /** 发送者 QQ 号 */
  senderUin?: string;
  senderUid?: string;
  sendNickName?: string;
  sendMemberName?: string;
  elements?: Array<{
    textElement?: { content?: string } | null;
    grayTipElement?: { revokeElement?: unknown } | null;
  } | null>;
}

/**
 * 原始 NTQQ 记录 → 归一化消息。
 * msgType=5 是灰条（撤回提示、入群提示等系统消息），单独标记。
 */
function normalizeMessage(raw: RawNtqqMessage): QceMessage {
  const text = (raw.elements ?? [])
    .map((element) => element?.textElement?.content ?? '')
    .filter(Boolean)
    .join('');
  const recalled = (raw.elements ?? []).some(
    (element) => element?.grayTipElement?.revokeElement != null,
  );
  return {
    id: raw.msgId ?? `${raw.msgTime}_${raw.senderUin ?? raw.senderUid}_${text.slice(0, 20)}`,
    timestamp: Number(raw.msgTime ?? 0) * 1000,
    sender: {
      uin: raw.senderUin,
      name: raw.sendMemberName || raw.sendNickName || raw.senderUid || '未知',
    },
    type: String(raw.msgType ?? ''),
    content: { text },
    recalled,
    system: raw.msgType === 5,
  };
}

/**
 * 拉取某个群 [startTime, endTime]（毫秒）内的消息，自动翻页。
 * POST /api/messages/fetch，chatType=2 为群聊。
 */
export async function fetchGroupMessages(
  groupCode: string,
  startTimeMs: number,
  endTimeMs: number,
): Promise<QceMessage[]> {
  const messages: QceMessage[] = [];
  let page = 1;
  for (; ;) {
    const data = await qceRequest<{ messages: RawNtqqMessage[]; hasNext: boolean }>(
      '/api/messages/fetch',
      {
        method: 'POST',
        body: JSON.stringify({
          peer: { chatType: 2, peerUid: groupCode, peerUin: groupCode, guildId: '' },
          page,
          limit: 200,
          filter: { startTime: startTimeMs, endTime: endTimeMs },
        }),
      },
    );
    messages.push(...(data.messages ?? []).map(normalizeMessage));
    if (!data.hasNext) break;
    page += 1;
    if (page > 100) break; // 防御：单群单次最多 2 万条
  }
  return messages;
}
