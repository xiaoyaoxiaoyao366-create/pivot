'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader } from 'mysql2';
import { requireAuth, getCurrentUsername } from '@/auth';
import type { ActionResult, PostCardDB } from '@/app/lib/types';
import {
  createPostSchema,
  firstIssueMessage,
  formValues,
  loadMorePostsSchema,
  praiseSchema,
  sharePostSchema,
} from '@/app/lib/validations';
import {
  POSTS_PAGE_SIZE,
  fetchFilteredPostsPage,
  fetchPostsPage,
} from '@/app/lib/dal';

function toPostCardProps(post: PostCardDB) {
  return {
    ...post,
    authorNickname:
      post.authorNickname ||
      post.authorUsername ||
      String(post.authorQQNumber) ||
      '未知用户',
  };
}

export async function loadMorePosts(query: string, offset: number) {
  const parsed = loadMorePostsSchema.safeParse({ query, offset });
  if (!parsed.success) {
    return { posts: [], hasMore: false };
  }

  const { query: safeQuery, offset: safeOffset } = parsed.data;
  const rows = safeQuery
    ? await fetchFilteredPostsPage(safeQuery, safeOffset, POSTS_PAGE_SIZE + 1)
    : await fetchPostsPage(safeOffset, POSTS_PAGE_SIZE + 1);

  const hasMore = rows.length > POSTS_PAGE_SIZE;
  const posts = rows.slice(0, POSTS_PAGE_SIZE).map(toPostCardProps);

  return { posts, hasMore };
}

export async function createPost(formData: FormData): Promise<ActionResult> {
  await requireAuth();

  const parsed = createPostSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '标题至少需要2个字符'),
    };
  }

  const username = await getCurrentUsername();
  const { title, content } = parsed.data;
  const date = new Date();

  try {
    const [result] = await pool.query(
      'INSERT INTO post_cards (author_username,title,content,create_time) VALUES (?, ?, ?, ?)',
      [username, title, content, date],
    );
    const insertResult = result as ResultSetHeader;
    if (insertResult.affectedRows === 1) {
      return {
        message: '帖子创建成功',
        success: true,
      };
    }
    return {
      message: '帖子创建失败',
      success: false,
    };
  } catch (error) {
    console.error(error);
    return {
      message: '数据库错误：无法写入帖子！',
      success: false,
    };
  }
}

export async function handlePressPraise(postId: number, isPraised: boolean) {
  const parsed = praiseSchema.safeParse({ postId, isPraised });
  if (!parsed.success) {
    return firstIssueMessage(parsed.error, '无法点赞，请稍后再试');
  }

  const { postId: validPostId, isPraised: validIsPraised } = parsed.data;

  try {
    const delta = validIsPraised ? -1 : 1;
    const [result] = await pool.query(
      `
      UPDATE post_cards
      SET praise_count = praise_count + ?
      WHERE post_id = ?
    `,
      [delta, validPostId],
    );
    const updateResult = result as ResultSetHeader;
    if (updateResult.affectedRows === 1) {
      return '点赞操作成功';
    }
    return '点赞操作失败';
  } catch (error) {
    console.log('点赞错误', error);
    return '无法点赞，请稍后再试';
  }
}

/** 累计分享次数；链接复制在客户端 ShareButton 完成 */
export async function sharePost(postId: number): Promise<ActionResult> {
  const parsed = sharePostSchema.safeParse({ postId });
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '分享失败'),
    };
  }

  const { postId: validPostId } = parsed.data;

  try {
    const [result] = await pool.query(
      'UPDATE post_cards SET share_count = share_count + 1 WHERE post_id = ?',
      [validPostId],
    );
    const updateResult = result as ResultSetHeader;
    if (updateResult.affectedRows === 1) {
      return {
        success: true,
        message: '分享成功',
      };
    }
    return {
      success: false,
      message: '分享失败',
    };
  } catch (error) {
    console.log('分享错误', error);
    return {
      success: false,
      message: '分享失败',
    };
  }
}
