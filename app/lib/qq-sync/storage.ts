import fs from 'fs/promises';
import path from 'path';
import type {
  CategoriesFile,
  PendingPost,
  PendingPostsFile,
  QqCategory,
  SyncStateFile,
} from './types';

/**
 * JSON 暂存存储：所有数据落在 data/qq-sync/ 下，不直接操作数据库。
 * pending-posts.json 里的记录即为待导入 post_cards 表的数据。
 */

const DATA_DIR = path.join(process.cwd(), 'data', 'qq-sync');

const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');
const PENDING_POSTS_FILE = path.join(DATA_DIR, 'pending-posts.json');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const GROUPS_FILE = path.join(DATA_DIR, 'groups.json');

export const DEFAULT_CATEGORIES: QqCategory[] = [
  { name: '二手交易', page: 'resources' },
  { name: '校园活动', page: 'activities' },
  { name: '学习交流', page: 'campuswall' },
  { name: '失物招领', page: 'campuswall' },
  { name: '日常闲聊', page: 'campuswall' },
];
const MAX_PROCESSED_IDS = 5000;

/** 串行化写文件，避免并发运行时互相覆盖 */
let writeQueue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), 'utf-8');
  await fs.rename(tmp, file);
}

// ---------- 分类 ----------

export async function getCategories(): Promise<QqCategory[]> {
  const file = await readJson<CategoriesFile>(CATEGORIES_FILE, {
    updatedAt: '',
    categories: DEFAULT_CATEGORIES,
  });
  return file.categories.length > 0 ? file.categories : DEFAULT_CATEGORIES;
}

export async function addCategory(category: QqCategory): Promise<QqCategory[]> {
  return enqueue(async () => {
    const current = await getCategories();
    if (!current.some((item) => item.name === category.name)) {
      const file: CategoriesFile = {
        updatedAt: new Date().toISOString(),
        categories: [...current, category],
      };
      await writeJson(CATEGORIES_FILE, file);
      return file.categories;
    }
    return current;
  });
}

export async function removeCategory(name: string): Promise<QqCategory[]> {
  return enqueue(async () => {
    const current = await getCategories();
    const categories = current.filter((item) => item.name !== name);
    await writeJson(CATEGORIES_FILE, {
      updatedAt: new Date().toISOString(),
      categories,
    });
    return categories;
  });
}

// ---------- 暂存帖子 ----------

export async function getPendingPosts(): Promise<PendingPost[]> {
  const file = await readJson<PendingPostsFile>(PENDING_POSTS_FILE, {
    updatedAt: '',
    posts: [],
  });
  return file.posts;
}

/** 追加暂存帖子（按分类与群去重后由调用方生成） */
export async function appendPendingPosts(posts: PendingPost[]): Promise<void> {
  if (posts.length === 0) return;
  await enqueue(async () => {
    const current = await getPendingPosts();
    const file: PendingPostsFile = {
      updatedAt: new Date().toISOString(),
      posts: [...current, ...posts],
    };
    await writeJson(PENDING_POSTS_FILE, file);
  });
}

/** 删除暂存帖子（管理员确认导入数据库后调用）；messageIds 为空数组表示清空全部 */
export async function deletePendingPosts(messageIds: string[]): Promise<number> {
  return enqueue(async () => {
    const current = await getPendingPosts();
    if (messageIds.length === 0) {
      await writeJson(PENDING_POSTS_FILE, {
        updatedAt: new Date().toISOString(),
        posts: [],
      });
      return current.length;
    }
    const remove = new Set(messageIds);
    const posts = current.filter(
      (post) => !post.meta.messageIds.some((id) => remove.has(id)),
    );
    const removed = current.length - posts.length;
    await writeJson(PENDING_POSTS_FILE, {
      updatedAt: new Date().toISOString(),
      posts,
    });
    return removed;
  });
}

// ---------- 同步群白名单 ----------

/**
 * 允许同步的群号列表（data/qq-sync/groups.json）。
 * 只拉取白名单里的群（如二手、代取等公开信息群），
 * 管理员在设置页勾选维护；空列表表示全部不同步。
 */
export async function getSyncGroups(): Promise<string[]> {
  const file = await readJson<{ updatedAt: string; groupCodes: string[] }>(GROUPS_FILE, {
    updatedAt: '',
    groupCodes: [],
  });
  return file.groupCodes;
}

export async function setSyncGroups(groupCodes: string[]): Promise<string[]> {
  const unique = [...new Set(groupCodes)];
  await enqueue(() =>
    writeJson(GROUPS_FILE, {
      updatedAt: new Date().toISOString(),
      groupCodes: unique,
    }),
  );
  return unique;
}

// ---------- 同步游标 ----------

export async function getSyncState(): Promise<SyncStateFile> {
  return readJson<SyncStateFile>(STATE_FILE, {
    updatedAt: '',
    lastRunAt: Date.now() - 30 * 60 * 1000,
    processedIds: [],
  });
}

export async function saveSyncState(state: SyncStateFile): Promise<void> {
  await enqueue(() =>
    writeJson(STATE_FILE, {
      ...state,
      updatedAt: new Date().toISOString(),
      processedIds: state.processedIds.slice(-MAX_PROCESSED_IDS),
    }),
  );
}
