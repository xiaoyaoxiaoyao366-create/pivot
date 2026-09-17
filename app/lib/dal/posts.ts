import pool from '@/app/lib/db';
import type { ResultSetHeader } from 'mysql2';
import type { FetchPostsResult, PostCardDB, PostListCursor } from '@/app/lib/types';
import { searchQuerySchema } from '@/app/lib/validations';
import { toDate } from '@/app/lib/utils';

/** 校园墙每页条数；LIMIT 多取 1 条用于判断是否还有下一页 */
export const POSTS_PAGE_SIZE = 20;

/**
 * currentUserId 用于 LEFT JOIN 当前用户的点赞 / 收藏记录：
 * isPraised / isFavorited 由数据库直接判断（未登录传 0，永远不命中），
 * 避免逐帖回表查询；计数仍从 post_cards 表中取。
 */
const POST_SELECT = `
  SELECT
    p.post_id as postId,
    p.title as title,
    u.user_qq_number as authorQQNumber,
    u.username as authorUsername,
    u.nickname as authorNickname,
    u.avatar as authorAvatar,
    p.content,
    p.post_type as postType,
    p.view_count as viewCount,
    p.praise_count as praiseCount,
    p.favorite_count as favoriteCount,
    p.comment_count as commentCount,
    p.share_count as shareCount,
    p.is_deleted as isDeleted,
    p.is_anonymous as isAnonymous,
    p.imgs_url as imgsUrl,
    p.create_time as createTime,
    CASE WHEN up.user_id IS NULL THEN 0 ELSE 1 END as isPraised,
    CASE WHEN uf.user_id IS NULL THEN 0 ELSE 1 END as isFavorited
  FROM post_cards p
  LEFT JOIN users u ON u.id = p.author_id
  LEFT JOIN user_praises up ON up.post_id = p.post_id AND up.user_id = ?
  LEFT JOIN user_favorites uf ON uf.post_id = p.post_id AND uf.user_id = ?
`;

/** 站内用户发布校园墙帖子，返回新 post_id */
export async function insertPost(data: {
  authorId: number;
  title: string;
  content: string;
  anonymous: 0 | 1;
  imgsUrl: string | null;
}): Promise<number> {
  try {
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO post_cards (author_id, title, content, create_time, is_anonymous, imgs_url) VALUES (?, ?, ?, ?, ?, ?)',
      [data.authorId, data.title, data.content, new Date(), data.anonymous, data.imgsUrl],
    );
    return result.insertId;
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法写入帖子！');
  }
}

function toCursor(post: PostCardDB): PostListCursor {
  return {
    createTime: toDate(post.createTime).toISOString(),
    postId: post.postId,
  };
}

/**
 * 校园墙帖子列表（可选搜索 + 键集分页）。
 * query 为空或非法时返回全量时间线；cursor 有值时取该位置之后的下一页。
 */
export async function fetchPosts(
  currentUserId = 0,
  query = '',
  cursor: PostListCursor | null = null,
  pageSize = POSTS_PAGE_SIZE,
): Promise<FetchPostsResult> {
  const parsed = searchQuerySchema.safeParse(query);
  const safeQuery = parsed.success ? parsed.data : '';
  const hasQuery = safeQuery.length > 0;

  const filterClause = hasQuery
    // 只有非匿名消息才会查找用户名、昵称、QQ号相关的帖子
    ? `AND (
        p.title LIKE ? OR
        p.content LIKE ? OR
        p.post_type LIKE ? OR
        (
          p.is_anonymous = 0 AND (
            u.username LIKE ? OR
            u.nickname LIKE ? OR
            u.user_qq_number LIKE ?
          )
        )
      )`
    : '';

  const cursorClause = cursor
    ? 'AND (p.create_time < ? OR (p.create_time = ? AND p.post_id < ?))'
    : '';

  const params: unknown[] = [currentUserId, currentUserId];
  if (hasQuery) {
    const like = `%${safeQuery}%`;
    params.push(like, like, like, like, like, like);
  }
  if (cursor) {
    const cursorTime = toDate(cursor.createTime);
    params.push(cursorTime, cursorTime, cursor.postId);
  }

  try {
    const [rows] = await pool.query(
      `${POST_SELECT}
       WHERE p.is_deleted = 0 ${filterClause} ${cursorClause}
       ORDER BY p.create_time DESC, p.post_id DESC
       LIMIT ${pageSize + 1}`,
      params,
    );
    const list = rows as PostCardDB[];
    const hasMore = list.length > pageSize;
    const posts = hasMore ? list.slice(0, pageSize) : list;
    const last = posts[posts.length - 1];
    return {
      posts,
      nextCursor: hasMore && last ? toCursor(last) : null,
    };
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

/** 按 id 取单帖（深链打开弹窗时，帖子可能不在第一页） */
export async function fetchPostById(
  postId: number,
  currentUserId = 0,
): Promise<PostCardDB | null> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} WHERE p.is_deleted = 0 AND p.post_id = ? LIMIT 1`,
      [currentUserId, currentUserId, postId],
    );
    const list = rows as PostCardDB[];
    return list[0] ?? null;
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

/** 当前用户点赞过的帖子（profile「我喜欢的」） */
export async function fetchPraisedPostsByUser(userId: number): Promise<PostCardDB[]> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} WHERE p.is_deleted = 0 AND up.user_id IS NOT NULL ORDER BY up.create_time DESC`,
      [userId, userId],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取点赞帖子！');
  }
}

/** 当前用户收藏的帖子（profile「我收藏的」） */
export async function fetchFavoritedPostsByUser(userId: number): Promise<PostCardDB[]> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} WHERE p.is_deleted = 0 AND uf.user_id IS NOT NULL ORDER BY uf.create_time DESC`,
      [userId, userId],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取收藏帖子！');
  }
}

export interface HomeHotPostsResult {
  /** 选中日历日相对今天的偏移：0=今天，1=昨天… */
  dayOffset: number;
  posts: PostCardDB[];
}

/**
 * 首页校园墙热帖：优先取今天 create_time 中点赞最高的几条；
 * 若当天无帖则回退到昨天，再往前推，最多回溯 maxLookbackDays 天。
 */
export async function fetchHomeHotPosts(
  limit = 5,
  maxLookbackDays = 30,
  currentUserId = 0,
): Promise<HomeHotPostsResult> {
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 20));
  const safeLookback = Math.max(1, Math.min(Math.floor(maxLookbackDays), 90));

  try {
    const [dayRows] = await pool.query(
      `SELECT DATEDIFF(CURDATE(), DATE(create_time)) AS dayOffset
       FROM post_cards
       WHERE is_deleted = 0
         AND create_time >= CURDATE() - INTERVAL ? DAY
         AND create_time < CURDATE() + INTERVAL 1 DAY
       ORDER BY create_time DESC
       LIMIT 1`,
      [safeLookback],
    );
    const dayList = dayRows as Array<{ dayOffset: number }>;
    if (dayList.length === 0) {
      return { dayOffset: 0, posts: [] };
    }

    const dayOffset = Number(dayList[0].dayOffset);
    const [rows] = await pool.query(
      `${POST_SELECT}
       WHERE p.is_deleted = 0
         AND p.create_time >= CURDATE() - INTERVAL ? DAY
         AND p.create_time < CURDATE() - INTERVAL ? DAY + INTERVAL 1 DAY
       ORDER BY p.praise_count DESC, p.post_id DESC
       LIMIT ${safeLimit}`,
      [currentUserId, currentUserId, dayOffset, dayOffset],
    );
    return { dayOffset, posts: rows as PostCardDB[] };
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取校园墙热帖！');
  }
}
