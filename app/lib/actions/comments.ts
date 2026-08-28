'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader } from 'mysql2';
import { requireAuth, getCurrentUserJWTname } from '@/auth';
import { fetchUserIdByUsername } from '@/app/lib/dal';
import type { ActionResult, PostCommentDB } from '@/app/lib/types';
import {
  createCommentSchema,
  fetchCommentsSchema,
  firstIssueMessage,
  formValues,
} from '@/app/lib/validations';

export async function createPostComment(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  await requireAuth();

  const parsed = createCommentSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '评论内容不能为空'),
    };
  }

  const { content, postId } = parsed.data;

  try {
    const username = await getCurrentUserJWTname();
    // post_comments 以 user_id 关联 users.id，JWT 里只有用户名，需换算一次
    const userId = await fetchUserIdByUsername(username ?? '');
    if (!userId) {
      return {
        success: false,
        message: '账号不存在，请重新登录后再试',
      };
    }

    const [result1] = await pool.query(
      'INSERT INTO post_comments (post_id, content, user_id) VALUES (?, ?, ?)',
      [postId, content, userId],
    );
    const [result2] = await pool.query(
      'UPDATE post_cards SET comment_count = comment_count + 1 WHERE post_id = ?',
      [postId],
    );

    const insertResult1 = result1 as ResultSetHeader;
    const updateResult2 = result2 as ResultSetHeader;
    if (insertResult1.affectedRows === 1 && updateResult2.affectedRows === 1) {
      return {
        success: true,
        message: '发布评论成功',
      };
    }
    return {
      success: false,
      message: '发布评论失败',
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    console.log('发布评论错误', error);
    return {
      success: false,
      message: '发布评论失败',
    };
  }
}

/** 客户端组件按需拉取评论，需作为 Server Action 暴露 */
export async function fetchPostComments(postId: number): Promise<PostCommentDB[]> {
  const parsed = fetchCommentsSchema.safeParse({ postId });
  if (!parsed.success) {
    throw new Error(firstIssueMessage(parsed.error, '无法获取评论！'));
  }

  const { postId: validPostId } = parsed.data;

  try {
    const [result] = await pool.query(
      `SELECT
        c.comment_id as commentId,
        c.post_id as postId,
        u.username as username,
        u.nickname as nickname,
        c.content as content,
        c.create_time as createTime
      FROM post_comments c
      LEFT JOIN users u ON u.id = c.user_id
      WHERE c.post_id = ?
      ORDER BY c.create_time DESC
      `,
      [validPostId],
    );
    return result as PostCommentDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取评论！');
  }
}
