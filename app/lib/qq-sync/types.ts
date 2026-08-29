/**
 * QQ 群聊同步（定时任务）的类型定义。
 *
 * 数据流：QCE 插件 HTTP API 拉取群消息 → LLM 分类 → 生成符合
 * post_cards 表结构的记录 → 暂存到 data/qq-sync/pending-posts.json，
 * 等待管理员确认后导入数据库（当前阶段不直接操作数据库）。
 */

/**
 * 暂存的帖子：一条 QQ 消息 = 一篇帖子。字段与 post_cards 表对应
 * （post_id 由数据库自增，导入时生成）。导入时会按 authorId（QQ 号）
 * 自动补建 users 行，使昵称 / QQ 号能被 LEFT JOIN 带出。
 */
export interface PendingPost {
  /** 发送者 QQ 号（原始数据 senderUin），导入后作为 post_cards.author_id */
  authorId: string;
  /** 发送者 QQ 昵称（原始数据 sendMemberName / sendNickName），建 users 行用 */
  authorNickname: string;
  title: string;
  content: string;
  /** 分类名，对应 post_cards.post_type */
  postType: string;
  viewCount: number;
  praiseCount: number;
  favoriteCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: 0;
  isAnonymous: 0;
  imgsUrl: null;
  /** 消息发送时间（聊天记录原数据），ISO 字符串 */
  createTime: string;
  /** 暂存元数据（导入数据库时丢弃） */
  meta: {
    source: 'qq_group';
    groupId: string;
    groupName: string;
    messageIds: string[];
    classifiedAt: string;
    /** LLM 分类决定的页面归属，导入时按此路由 */
    page: TargetPage;
  };
}

export interface PendingPostsFile {
  updatedAt: string;
  posts: PendingPost[];
}

/** 分类要放的网页部分 */
export type TargetPage = 'campuswall' | 'resources' | 'activities';

/** 分类 = LLM 分类的标签 + 决定内容最终出现在哪个页面 */
export interface QqCategory {
  name: string;
  page: TargetPage;
}

export interface CategoriesFile {
  updatedAt: string;
  categories: QqCategory[];
}

/** 采集游标：上次运行时间 + 已处理消息 id（防重复），id 列表有上限 */
export interface SyncStateFile {
  updatedAt: string;
  /** 上次成功拉取的时间（ms），下次从该时间增量拉取 */
  lastRunAt: number;
  processedIds: string[];
}

export interface SyncRunSummary {
  ok: boolean;
  skipped?: string;
  groups: number;
  newMessages: number;
  classified: number;
  createdPosts: number;
  error?: string;
}

/**
 * 归一化后的群消息（由 qce-client 从原始 NTQQ 记录转换而来）。
 * sender.uin 为发送者 QQ 号（senderUin），sender.name 为群名片或 QQ 昵称。
 */
export interface QceMessage {
  id: string;
  timestamp: number;
  sender?: {
    uin?: string;
    name?: string;
    nickname?: string;
  };
  type: string;
  content?: {
    text?: string;
  };
  recalled?: boolean;
  system?: boolean;
}
