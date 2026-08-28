'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader } from 'mysql2';
import { revalidatePath } from 'next/cache';
import { requireAuth, getCurrentUserJWTname } from '@/auth';
import { fetchUserByUsername, fetchUserIdByUsername } from '@/app/lib/dal';
import type { ActionResult } from '@/app/lib/types';
import {
  createPostSchema,
  deletePostSchema,
  firstIssueMessage,
  formValues,
  ParisePostSchema,
  sharePostSchema,
  viewPostSchema,
} from '@/app/lib/validations';

export async function createPost(formData: FormData): Promise<ActionResult> {
  await requireAuth();
  const parsed = createPostSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '标题至少需要2个字符'),
    };
  }
  const { title, content, anonymous } = parsed.data;
  const username = await getCurrentUserJWTname();
  // post_cards 以 author_id 关联 users.id，JWT 里只有用户名，需换算一次
  const authorId = await fetchUserIdByUsername(username ?? '');
  if (!authorId) {
    return {
      success: false,
      message: '账号不存在，请重新登录后再试',
    };
  }
  const date = new Date();

  try {
    const [result] = await pool.query(
      'INSERT INTO post_cards (author_id,title,content,create_time,is_anonymous) VALUES (?, ?, ?, ?, ?)',
      [authorId, title, content, date, anonymous],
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
  await requireAuth();
  const parsed = ParisePostSchema.safeParse({ postId, isPraised });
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

/** 累计浏览次数；由帖子卡片的眼睛图标触发，弹窗内不重复计数 */
export async function incrementViewCount(postId: number): Promise<ActionResult> {
  const parsed = viewPostSchema.safeParse({ postId });
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '浏览计数失败'),
    };
  }

  const { postId: validPostId } = parsed.data;

  try {
    const [result] = await pool.query(
      'UPDATE post_cards SET view_count = view_count + 1 WHERE post_id = ?',
      [validPostId],
    );
    const updateResult = result as ResultSetHeader;
    if (updateResult.affectedRows === 1) {
      return {
        success: true,
        message: '浏览计数成功',
      };
    }
    return {
      success: false,
      message: '浏览计数失败',
    };
  } catch (error) {
    console.log('浏览计数错误', error);
    return {
      success: false,
      message: '浏览计数失败',
    };
  }
}

/** 软删除帖子（仅 admin）：将 is_deleted 置为 1，列表查询会自动过滤 */
export async function deletePost(postId: number): Promise<ActionResult> {
  const user = await requireAuth();
  const userinfo = await fetchUserByUsername(user.username);
  const userGroup = userinfo?.user_group;
  if (userGroup !== 'admin') {
    return {
      success: false,
      message: '没有删除帖子的权限',
    };
  }

  const parsed = deletePostSchema.safeParse({ postId });
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '删除失败'),
    };
  }

  const { postId: validPostId } = parsed.data;

  try {
    const [result] = await pool.query(
      'UPDATE post_cards SET is_deleted = 1 WHERE post_id = ? AND is_deleted = 0',
      [validPostId],
    );
    const updateResult = result as ResultSetHeader;
    if (updateResult.affectedRows === 1) {
      revalidatePath('/mainpage/campuswall');
      return {
        success: true,
        message: '帖子已删除',
      };
    }
    return {
      success: false,
      message: '帖子不存在或已被删除',
    };
  } catch (error) {
    console.log('删除帖子错误', error);
    return {
      success: false,
      message: '删除失败，请稍后再试',
    };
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
