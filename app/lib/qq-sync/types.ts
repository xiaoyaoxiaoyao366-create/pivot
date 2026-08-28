/**
 * QQ 群聊同步（定时任务）的类型定义。
 *
 * 数据流：QCE 插件 HTTP API 拉取群消息 → LLM 分类 → 生成符合
 * post_cards 表结构的记录 → 暂存到 data/qq-sync/pending-posts.json，
 * 等待管理员确认后导入数据库（当前阶段不直接操作数据库）。
 */

/** 暂存的帖子：字段与 post_cards 表一一对应（post_id 由数据库自增，导入时生成） */
export interface PendingPost {
  /** post_cards.author_id 为 varchar(45)，机器人导入统一写 'qq_bot' */
  authorId: string;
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
  /** DATETIME，ISO 字符串 */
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

/** QCE /api/messages/fetch 返回的消息（字段做宽容处理） */
export interface QceMessage {
  id: string;
  timestamp: number;
  time?: string;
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
