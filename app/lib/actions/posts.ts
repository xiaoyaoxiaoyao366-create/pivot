'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader } from 'mysql2';
import { requireAuth, getCurrentUsername } from '@/auth';
import type { ActionResult } from '@/app/lib/types';

export async function createPost(formData: FormData): Promise<ActionResult> {
  await requireAuth();

  const username = await getCurrentUsername();
  const title = formData.get('title') as string;
  const content = formData.get('content') as string;

  if (!title || title.trim().length < 2) {
    return {
      success: false,
      message: '标题至少需要2个字符',
    };
  }

  if (!content || content.trim().length < 5) {
    return {
      success: false,
      message: '内容至少需要5个字符',
    };
  }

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
  try {
    const delta = isPraised ? -1 : 1;
    const [result] = await pool.query(
      `
      UPDATE post_cards
      SET praise_count = praise_count + ?
      WHERE post_id = ?
    `,
      [delta, postId],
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
  try {
    const [result] = await pool.query(
      'UPDATE post_cards SET share_count = share_count + 1 WHERE post_id = ?',
      [postId],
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