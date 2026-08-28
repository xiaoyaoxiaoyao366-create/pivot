import pool from '@/app/lib/db';
import type { PostCardDB } from '@/app/lib/types';
import { searchQuerySchema } from '@/app/lib/validations';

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

export async function fetchPosts(currentUserId = 0): Promise<PostCardDB[] | null> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} WHERE p.is_deleted = 0 ORDER BY p.create_time DESC`,
      [currentUserId, currentUserId],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

export async function fetchFilteredPosts(query: string, currentUserId = 0): Promise<PostCardDB[] | null> {
  const parsed = searchQuerySchema.safeParse(query);
  if (!parsed.success) {
    return [];
  }
  const safeQuery = parsed.data;

  try {
    const [rows] = await pool.query(
      `
      ${POST_SELECT}
      WHERE
        p.is_deleted = 0 AND (
          p.title LIKE ? OR
          u.username LIKE ? OR
          u.nickname LIKE ? OR
          u.user_qq_number LIKE ? OR
          p.content LIKE ? OR
          p.post_type LIKE ?
        )
      ORDER BY p.create_time DESC
      `,
      [currentUserId, currentUserId, `%${safeQuery}%`, `%${safeQuery}%`, `%${safeQuery}%`, `%${safeQuery}%`, `%${safeQuery}%`, `%${safeQuery}%`],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

/** 当前用户点赞过的帖子（profile「我喜欢的」） */
export async function fetchPraisedPostsByUser(userId: number): Promise<PostCardDB[]> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} WHERE p.is_deleted = 0 AND up.user_id IS NOT NULL ORDER BY up.created_at DESC`,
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
      `${POST_SELECT} WHERE p.is_deleted = 0 AND uf.user_id IS NOT NULL ORDER BY uf.created_at DESC`,
      [userId, userId],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取收藏帖子！');
  }
}
