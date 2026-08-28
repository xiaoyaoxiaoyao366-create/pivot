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
  for (;;) {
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

interface FetchMessagesResponse {
  messages: QceMessage[];
  totalCount: number;
  hasNext: boolean;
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
  for (;;) {
    const data = await qceRequest<FetchMessagesResponse>('/api/messages/fetch', {
      method: 'POST',
      body: JSON.stringify({
        peer: { chatType: 2, peerUid: groupCode, peerUin: groupCode, guildId: '' },
        page,
        limit: 500,
        filter: { startTime: startTimeMs, endTime: endTimeMs },
      }),
    });
    messages.push(...(data.messages ?? []));
    if (!data.hasNext) break;
    page += 1;
    if (page > 100) break; // 防御：单群单次最多 5 万条
  }
  return messages;
}
