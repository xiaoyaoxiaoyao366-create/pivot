import { classifyMessages, isLlmConfigured } from './llm';
import { fetchAllGroups, fetchGroupMessages, getQceLoginStatus } from './qce-client';
import {
  appendPendingPosts,
  getCategories,
  getPendingPosts,
  getSyncState,
  saveSyncState,
} from './storage';
import type { PendingPost, QceMessage, QqCategory, SyncRunSummary } from './types';

/**
 * 定时采集主流程（每 30 分钟由调度器触发，也可在设置页手动触发）：
 * 1. 检查 QCE 是否已登录 QQ
 * 2. 拉取所有群聊在上次运行之后的增量消息
 * 3. 调 LLM 分类（分类决定帖子最终出现在哪个页面）
 * 4. 按「群 × 分类」聚合成符合 post_cards 表结构的记录，追加到暂存 JSON
 */

/** 防止上一次运行未结束时重复触发 */
let running = false;

/** 纯文本消息才进入分类流程；系统消息、撤回消息、无文本消息跳过 */
function isUsableMessage(message: QceMessage): boolean {
  if (message.recalled || message.system) return false;
  const text = message.content?.text?.trim();
  return Boolean(text && text.length > 0);
}

function buildPost(
  group: { groupCode: string; groupName: string },
  category: QqCategory,
  messages: QceMessage[],
): PendingPost {
  const lines = messages.map((message) => {
    const sender = message.sender?.name || message.sender?.nickname || '未知';
    const time = new Date(message.timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Shanghai',
    });
    return `[${time}] ${sender}：${(message.content?.text || '').trim()}`;
  });

  const dateLabel = new Date(messages[0].timestamp).toLocaleDateString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  });
  // post_cards.title 为 varchar(45)，控制标题长度
  const title = `${group.groupName}｜${category.name} ${dateLabel}`.slice(0, 45);

  return {
    authorId: 'qq_bot',
    title,
    content: lines.join('\n'),
    postType: category.name,
    viewCount: 0,
    praiseCount: 0,
    favoriteCount: 0,
    commentCount: 0,
    shareCount: 0,
    isDeleted: 0,
    isAnonymous: 0,
    imgsUrl: null,
    createTime: new Date().toISOString(),
    meta: {
      source: 'qq_group',
      groupId: group.groupCode,
      groupName: group.groupName,
      messageIds: messages.map((message) => message.id),
      classifiedAt: new Date().toISOString(),
      page: category.page,
    },
  };
}

export async function runQqSync(): Promise<SyncRunSummary> {
  const summary: SyncRunSummary = {
    ok: false,
    groups: 0,
    newMessages: 0,
    classified: 0,
    createdPosts: 0,
  };

  if (running) {
    summary.skipped = '上一次同步尚未结束';
    return summary;
  }
  running = true;
  try {
    // 未配置 LLM 时直接跳过，避免白跑采集
    if (!isLlmConfigured()) {
      summary.skipped = '未配置 LLM_API_KEY';
      return summary;
    }

    // 1. 登录检查
    const login = await getQceLoginStatus();
    if (!login.online) {
      summary.skipped = 'QCE 未登录 QQ 号';
      return summary;
    }

    // 2. 拉取所有群聊的增量消息
    const [groups, state, categories] = await Promise.all([
      fetchAllGroups(),
      getSyncState(),
      getCategories(),
    ]);
    const startTime = state.lastRunAt;
    const endTime = Date.now();
    const processed = new Set(state.processedIds);

    summary.groups = groups.length;
    const collected: Array<{ groupCode: string; groupName: string; messages: QceMessage[] }> = [];

    for (const group of groups) {
      let messages: QceMessage[];
      try {
        messages = await fetchGroupMessages(group.groupCode, startTime, endTime);
      } catch (error) {
        console.error(`[qq-sync] 拉取群 ${group.groupName} 失败:`, error);
        continue;
      }
      const usable = messages.filter(
        (message) => isUsableMessage(message) && !processed.has(message.id),
      );
      if (usable.length > 0) {
        collected.push({
          groupCode: group.groupCode,
          groupName: group.groupName,
          messages: usable,
        });
      }
    }

    const totalNew = collected.reduce((sum, item) => sum + item.messages.length, 0);
    summary.newMessages = totalNew;
    if (totalNew === 0) {
      await saveSyncState({ updatedAt: '', lastRunAt: endTime, processedIds: state.processedIds });
      summary.ok = true;
      return summary;
    }

    // 3. LLM 分类（决定帖子放在哪个页面部分）
    const flatMessages = collected.flatMap((item) => item.messages);
    const assignments = await classifyMessages(categories, flatMessages);
    assignments.forEach((category) => {
      if (category !== 'ignore') summary.classified += 1;
    });

    // 4. 按「群 × 分类」聚合成 post_cards 结构并写入暂存 JSON
    const pendingPosts = await getPendingPosts();
    const existingMessageIds = new Set(
      pendingPosts.flatMap((post) => post.meta.messageIds),
    );
    const newPosts: PendingPost[] = [];

    for (const item of collected) {
      const buckets = new Map<string, QceMessage[]>();
      for (const message of item.messages) {
        const category = assignments.get(message.id);
        if (!category || category === 'ignore') continue;
        if (existingMessageIds.has(message.id)) continue;
        const bucket = buckets.get(category);
        if (bucket) {
          bucket.push(message);
        } else {
          buckets.set(category, [message]);
        }
      }

      for (const [categoryName, messages] of buckets) {
        const category =
          categories.find((item) => item.name === categoryName) ??
          ({ name: categoryName, page: 'campuswall' } as QqCategory);
        messages.sort((a, b) => a.timestamp - b.timestamp);
        newPosts.push(buildPost(item, category, messages));
      }
    }

    await appendPendingPosts(newPosts);
    summary.createdPosts = newPosts.length;

    // 5. 更新游标
    await saveSyncState({
      updatedAt: '',
      lastRunAt: endTime,
      processedIds: [
        ...state.processedIds,
        ...flatMessages.map((message) => message.id),
      ],
    });

    summary.ok = true;
    console.log(
      `[qq-sync] 完成：${summary.groups} 个群，${summary.newMessages} 条新消息，` +
      `${summary.classified} 条已分类，生成 ${summary.createdPosts} 篇暂存帖子`,
    );
    return summary;
  } catch (error) {
    summary.error = error instanceof Error ? error.message : String(error);
    console.error('[qq-sync] 同步失败:', error);
    return summary;
  } finally {
    running = false;
  }
}
