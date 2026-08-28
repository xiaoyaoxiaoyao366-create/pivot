import type { QceMessage, QqCategory, TargetPage } from './types';

/**
 * 大语言模型分类：调用 OpenAI 兼容的 /chat/completions 接口
 * （DeepSeek、通义千问、Kimi 等均兼容），把群消息归入配置的分类，
 * 无法归类或无价值的消息返回 ignore。
 *
 * 环境变量：
 *   LLM_API_KEY    必填
 *   LLM_BASE_URL   默认 https://api.openai.com/v1
 *   LLM_MODEL      默认 gpt-4o-mini
 */

const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_BASE_URL = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const LLM_MODEL = process.env.LLM_MODEL || 'gpt-4o-mini';

const PAGE_LABELS: Record<TargetPage, string> = {
  campuswall: '校园墙帖子流（普通讨论、求助、闲聊等）',
  resources: '二手资源页（出售 / 出闲置 / 求购物品）',
  activities: '活动信息页（讲座、社团、竞赛、招聘等）',
};

export function isLlmConfigured(): boolean {
  return LLM_API_KEY.length > 0;
}

/** 单次请求最多分类的消息条数（控制 prompt 体积） */
const BATCH_SIZE = 50;

interface ChatCompletionResponse {
  choices?: Array<{
    message?: { content?: string };
  }>;
}

/** 单条待分类消息的精简形状 */
interface ClassifiableMessage {
  id: string;
  sender: string;
  text: string;
}

function buildPrompt(categories: QqCategory[], messages: ClassifiableMessage[]): string {
  const categoryLines = categories
    .map((item) => `- ${item.name}（放进${PAGE_LABELS[item.page]}）`)
    .join('\n');
  const messageLines = messages
    .map((item) => `{"id":"${item.id}","sender":"${item.sender}","text":${JSON.stringify(item.text)}}`)
    .join('\n');

  return [
    '你是校园论坛的内容审核员。下面是从 QQ 群聊中抓取的消息，请把每条消息归入最合适的分类。',
    '只输出 JSON，不要输出其他内容，格式：{"results":[{"id":"消息id","category":"分类名"}]}',
    '',
    '可用分类（category 必须严格使用下列名称之一）：',
    categoryLines,
    '- ignore（无实质内容、纯表情、广告刷屏、闲聊灌水等不值得展示的消息）',
    '',
    '消息列表：',
    messageLines,
  ].join('\n');
}

function parseResults(raw: string, validNames: Set<string>): Map<string, string> {
  const map = new Map<string, string>();
  // 宽容解析：剥掉可能的 ```json 包裹
  const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  let parsed: { results?: Array<{ id?: string; category?: string }> };
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return map;
  }
  for (const item of parsed.results ?? []) {
    if (!item.id || !item.category) continue;
    const category = item.category.trim();
    if (category === 'ignore') {
      map.set(item.id, 'ignore');
    } else if (validNames.has(category)) {
      map.set(item.id, category);
    }
  }
  return map;
}

async function classifyBatch(
  categories: QqCategory[],
  messages: ClassifiableMessage[],
): Promise<Map<string, string>> {
  const response = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: buildPrompt(categories, messages),
        },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`LLM 请求失败（HTTP ${response.status}）`);
  }
  const body = (await response.json()) as ChatCompletionResponse;
  const raw = body.choices?.[0]?.message?.content ?? '';
  const validNames = new Set(categories.map((item) => item.name));
  return parseResults(raw, validNames);
}

/**
 * 把消息批量分类。
 * 返回 Map<消息id, 分类名 | 'ignore'>，没出现在 Map 里的消息视作 ignore。
 */
export async function classifyMessages(
  categories: QqCategory[],
  messages: QceMessage[],
): Promise<Map<string, string>> {
  const results = new Map<string, string>();
  const classifiable: ClassifiableMessage[] = messages.map((message) => ({
    id: message.id,
    sender: message.sender?.name || message.sender?.nickname || '未知',
    text: (message.content?.text || '').slice(0, 300),
  }));

  for (let i = 0; i < classifiable.length; i += BATCH_SIZE) {
    const batch = classifiable.slice(i, i + BATCH_SIZE);
    const batchResult = await classifyBatch(categories, batch);
    batchResult.forEach((value, key) => results.set(key, value));
  }
  return results;
}
