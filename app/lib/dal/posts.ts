import pool from '@/app/lib/db';
import type { PostCardDB } from '@/app/lib/types';
import { searchQuerySchema } from '@/app/lib/validations';

export const POSTS_PAGE_SIZE = 12;

const POST_SELECT = `
  SELECT
    p.post_id as postId,
    p.title as title,
    p.author_qq_number as authorQQNumber,
    p.author_username as authorUsername,
    u.nickname as authorNickname,
    p.content,
    p.post_type as postType,
    p.view_count as viewCount,
    p.praise_count as praiseCount,
    p.comment_count as commentCount,
    p.share_count as shareCount,
    p.is_deleted as isDeleted,
    p.is_anonymous as isAnonymous,
    p.imgs_url as imgsUrl,
    p.create_time as createTime
  FROM post_cards p
  LEFT JOIN users u ON u.username = p.author_username
`;

export async function fetchPostsPage(
  offset: number,
  limit: number,
): Promise<PostCardDB[]> {
  try {
    const [rows] = await pool.query(
      `${POST_SELECT} ORDER BY p.create_time DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

export async function fetchFilteredPostsPage(
  query: string,
  offset: number,
  limit: number,
): Promise<PostCardDB[]> {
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
        p.title LIKE ? OR
        p.author_username LIKE ? OR
        u.nickname LIKE ? OR
        p.author_qq_number LIKE ? OR
        p.content LIKE ? OR
        p.post_type LIKE ?
      ORDER BY p.create_time DESC
      LIMIT ? OFFSET ?
      `,
      [
        `%${safeQuery}%`,
        `%${safeQuery}%`,
        `%${safeQuery}%`,
        `%${safeQuery}%`,
        `%${safeQuery}%`,
        `%${safeQuery}%`,
        limit,
        offset,
      ],
    );
    return rows as PostCardDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}
