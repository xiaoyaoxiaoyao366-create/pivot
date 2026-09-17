import pool from '@/app/lib/db';
import type { ResultSetHeader } from 'mysql2';
import type {
  FetchSecondHandResult,
  SecondHandFilters,
  SecondHandListCursor,
  SecondHandPostDB,
} from '@/app/lib/types/second-hand';
import { searchQuerySchema } from '@/app/lib/validations';
import { toDate } from '@/app/lib/utils';

/** 二手资源每页条数；LIMIT 多取 1 条用于判断是否还有下一页 */
export const SECOND_HAND_PAGE_SIZE = 20;

const SECOND_HAND_SELECT = `
  SELECT
    p.post_id as postId,
    p.post_item_name as postItemName,
    p.price_cent as priceCent,
    p.content,
    p.selling_type as sellingType,
    p.post_type as postType,
    p.imgs_url as imgsUrl,
    p.create_time as createTime,
    p.share_count as shareCount,
    u.user_qq_number as authorQQNumber,
    u.avatar as authorAvatar,
    u.username as authorUsername,
    u.nickname as authorNickname
  FROM second_hand_posts p
  LEFT JOIN users u ON u.id = p.author_id
`;
// 一个用来无限加载的游标
function toCursor(post: SecondHandPostDB): SecondHandListCursor {
  return {
    createTime: toDate(post.createTime).toISOString(),
    postId: post.postId,
  };
}

/**
 * 二手帖子列表（可选搜索 / 出售求购 / 类型 / 价格 + 键集分页）。
 * cursor 有值时取该位置之后的下一页。
 */
export async function fetchSecondHandPosts(
  filters: SecondHandFilters = {},
  cursor: SecondHandListCursor | null = null,
  pageSize = SECOND_HAND_PAGE_SIZE,
): Promise<FetchSecondHandResult> {
  // 在搜索框输入的
  const parsed = searchQuerySchema.safeParse(filters.query ?? '');
  const safeQuery = parsed.success ? parsed.data : '';
  const hasQuery = safeQuery.length > 0;
  // 筛选器里的
  const sellingType = filters.sellingType?.trim() || null;
  const postType = filters.postType?.trim() || null;
  const priceNegotiable = Boolean(filters.priceNegotiable);
  const minPriceCent =
    !priceNegotiable && filters.minPriceCent != null ? filters.minPriceCent : null;
  const maxPriceCent =
    !priceNegotiable && filters.maxPriceCent != null ? filters.maxPriceCent : null;

  const filterParts: string[] = [];
  const params: unknown[] = [];
  // sql语句的第二部分，搜索查询
  if (hasQuery) {
    const like = `%${safeQuery}%`;
    filterParts.push(`(
      p.post_item_name LIKE ? OR
      p.content LIKE ? OR
      p.post_type LIKE ? OR
      p.selling_type LIKE ? OR
      u.nickname LIKE ? OR
      u.username LIKE ? OR
      u.user_qq_number LIKE ?
    )`);
    params.push(like, like, like, like, like, like, like);
  }
  // 买卖属性
  if (sellingType) {
    filterParts.push('p.selling_type = ?');
    params.push(sellingType);
  }
  // 帖子类别
  if (postType) {
    filterParts.push('p.post_type = ?');
    params.push(postType);
  }
  // 价格：面议（NULL）或区间（分）
  if (priceNegotiable) {
    filterParts.push('p.price_cent IS NULL');
  } else {
    if (minPriceCent != null) {
      filterParts.push('p.price_cent >= ?');
      params.push(minPriceCent);
    }
    if (maxPriceCent != null) {
      filterParts.push('p.price_cent <= ?');
      params.push(maxPriceCent);
    }
  }
  // 加载游标后的帖子
  if (cursor) {
    filterParts.push('(p.create_time < ? OR (p.create_time = ? AND p.post_id < ?))');
    const cursorTime = toDate(cursor.createTime);
    params.push(cursorTime, cursorTime, cursor.postId);
  }
  // 有查询参数的时候插入在sql最后的语句
  const whereClause = filterParts.length > 0 ? `WHERE ${filterParts.join(' AND ')}` : '';
  // 整体查询语句
  try {
    const [rows] = await pool.query(
      `${SECOND_HAND_SELECT}
       ${whereClause}
       ORDER BY p.create_time DESC, p.post_id DESC
       LIMIT ${pageSize + 1}`,
      params,
    );
    const list = rows as SecondHandPostDB[];
    const hasMore = list.length > pageSize;
    const posts = hasMore ? list.slice(0, pageSize) : list;
    const last = posts[posts.length - 1];
    return {
      posts,
      nextCursor: hasMore && last ? toCursor(last) : null,
    };
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取二手帖子！');
  }
}

/** 统计 create_time 为当天的二手帖数量（按数据库本地日期） */
export async function countTodaySecondHandPosts(): Promise<number> {
  try {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS cnt
       FROM second_hand_posts
       WHERE create_time >= CURDATE()
         AND create_time < CURDATE() + INTERVAL 1 DAY`,
    );
    const list = rows as Array<{ cnt: number }>;
    return Number(list[0]?.cnt ?? 0);
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法统计今日更新！');
  }
}

/** 今日上新的二手帖（出售 / 求购均包含），按 create_time 新到旧 */
export async function fetchTodaySecondHandPosts(
  limit = 6,
): Promise<SecondHandPostDB[]> {
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 20));
  try {
    const [rows] = await pool.query(
      `${SECOND_HAND_SELECT}
       WHERE p.create_time >= CURDATE()
         AND p.create_time < CURDATE() + INTERVAL 1 DAY
       ORDER BY p.create_time DESC, p.post_id DESC
       LIMIT ${safeLimit}`,
    );
    return rows as SecondHandPostDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取今日二手帖！');
  }
}

/** 站内用户发布二手帖，返回新 post_id */
export async function insertSecondHandPost(data: {
  authorId: number;
  postItemName: string;
  priceCent: number | null;
  content: string;
  sellingType: string;
  postType: string;
  imgsUrl: string | null;
}): Promise<number> {
  try {
    // 直接返回一个写操作的专属类型的结果
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO second_hand_posts
         (author_id, post_item_name, price_cent, content, selling_type, post_type, create_time, imgs_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.authorId,
        data.postItemName,
        data.priceCent,
        data.content,
        data.sellingType,
        data.postType,
        new Date(),
        data.imgsUrl,
      ],
    );
    return result.insertId;
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法发布二手帖！');
  }
}

/** 按 id 查单条二手帖（深链展开用） */
export async function fetchSecondHandPostById(
  postId: number,
): Promise<SecondHandPostDB | null> {
  if (!postId) return null;
  try {
    const [rows] = await pool.query(`${SECOND_HAND_SELECT} WHERE p.post_id = ? LIMIT 1`, [
      postId,
    ]);
    const list = rows as SecondHandPostDB[];
    return list[0] ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    return null;
  }
}
