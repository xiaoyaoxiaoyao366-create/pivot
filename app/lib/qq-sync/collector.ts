import { classifyMessages, isLlmConfigured } from './llm';
import { fetchAllGroups, fetchGroupMessages, getQceLoginStatus } from './qce-client';
import {
  appendPendingPosts,
  getCategories,
  getPendingPosts,
  getSyncGroups,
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
  message: QceMessage,
): PendingPost {
  const text = (message.content?.text || '').trim();
  // 标题取正文前 30 字；正文太短时用「群名｜分类」兜底
  const title =
    text.length > 0 ? text.replace(/\s+/g, ' ').slice(0, 30) : `${group.groupName}｜${category.name}`;

  return {
    // author_id 用发送者 QQ 号，导入时会自动补建对应 users 行
    authorId: message.sender?.uin || '0',
    authorNickname: message.sender?.name || '未知用户',
    title,
    content: text,
    postType: category.name,
    viewCount: 0,
    praiseCount: 0,
    favoriteCount: 0,
    commentCount: 0,
    shareCount: 0,
    isDeleted: 0,
    isAnonymous: 0,
    imgsUrl: null,
    // 帖子创建时间 = 聊天记录里的消息发送时间
    createTime: new Date(message.timestamp).toISOString(),
    meta: {
      source: 'qq_group',
      groupId: group.groupCode,
      groupName: group.groupName,
      messageIds: [message.id],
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

    // 2. 拉取白名单群聊的增量消息（只同步管理员勾选的公开信息群）
    const [allGroups, state, categories, allowedGroups] = await Promise.all([
      fetchAllGroups(),
      getSyncState(),
      getCategories(),
      getSyncGroups(),
    ]);
    const groups = allGroups.filter((group) => allowedGroups.includes(group.groupCode));
    if (groups.length === 0) {
      summary.skipped = '未勾选任何同步群（请在设置页选择要同步的群聊）';
      return summary;
    }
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

    // 4. 一条消息 = 一篇帖子，生成 post_cards 结构并写入暂存 JSON
    const pendingPosts = await getPendingPosts();
    const existingMessageIds = new Set(
      pendingPosts.flatMap((post) => post.meta.messageIds),
    );
    const newPosts: PendingPost[] = [];

    for (const item of collected) {
      for (const message of item.messages) {
        const categoryName = assignments.get(message.id);
        if (!categoryName || categoryName === 'ignore') continue;
        if (existingMessageIds.has(message.id)) continue;
        const category =
          categories.find((item) => item.name === categoryName) ??
          ({ name: categoryName, page: 'campuswall' } as QqCategory);
        newPosts.push(buildPost(item, category, message));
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
