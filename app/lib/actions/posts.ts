'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { revalidatePath } from 'next/cache';
import { requireAuth, getCurrentUserJWTPid } from '@/auth';
import { fetchUserById } from '@/app/lib/dal';
import type { ActionResult } from '@/app/lib/types';
import {
  createPostSchema,
  deletePostSchema,
  firstIssueMessage,
  formValues,
  postIdSchema,
  sharePostSchema,
  viewPostSchema,
} from '@/app/lib/validations';
import { requireAdminApi } from '@/app/lib/qq-sync/guard';
import { deletePendingPosts, getPendingPosts } from '@/app/lib/qq-sync/storage';
import type { PendingPost } from '@/app/lib/qq-sync/types';

/**
 * 把暂存 JSON（data/qq-sync/pending-posts.json）中的帖子导入 post_cards 表。
 * 仅管理员可调用；逐条插入，成功的条目从暂存区移除，失败的保留待重试。
 */
export async function importPendingPosts(): Promise<{
  success: boolean;
  message: string;
  imported: number;
  failed: number;
}> {
  const guard = await requireAdminApi();
  if (!guard.ok) {
    return { success: false, message: guard.message, imported: 0, failed: 0 };
  }

  const posts = await getPendingPosts();
  if (posts.length === 0) {
    return { success: true, message: '暂存区为空，没有可导入的帖子', imported: 0, failed: 0 };
  }

  let imported = 0;
  let failed = 0;
  const importedIds: string[] = [];

  for (const post of posts) {
    if (await insertPendingPost(post)) {
      imported += 1;
      importedIds.push(post.meta.messageIds[0]);
    } else {
      failed += 1;
    }
  }

  if (importedIds.length > 0) {
    await deletePendingPosts(importedIds);
    revalidatePath('/mainpage/campuswall');
  }

  const parts = [`成功导入 ${imported} 篇帖子`];
  if (failed > 0) parts.push(`${failed} 篇失败（已保留在暂存区）`);
  return { success: failed === 0, message: parts.join('，'), imported, failed };
}

/**
 * 按发送者 QQ 号补建 users 行（昵称 / QQ 号 / 头像），幂等：
 * 先按 user_qq_number 找已有用户，没有则新建（id 走自增主键），
 * 已存在则刷新昵称与头像。返回 users.id 供 post_cards.author_id 使用。
 * 注意 users.id 是 INT（上限约 21.4 亿），装不下 10 位 QQ 号，
 * 所以 QQ 号只存 user_qq_number（BIGINT），不能当主键。
 */
async function upsertQqUser(post: PendingPost): Promise<number> {
  const uin = Number(post.authorId);
  if (!Number.isInteger(uin) || uin <= 0) return 0;

  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE user_qq_number = ? LIMIT 1',
    [uin],
  );
  if (existing.length > 0) {
    const userId = existing[0].id as number;
    await pool.query('UPDATE users SET nickname = ?, avatar = ? WHERE id = ?', [
      post.authorNickname || `QQ用户${post.authorId}`,
      `https://q1.qlogo.cn/g?b=qq&nk=${post.authorId}&s=640`,
      userId,
    ]);
    return userId;
  }

  // 密码写入随机值（非 bcrypt 哈希），该账号无法用于登录，仅供展示作者信息
  const password = `qq-import:${crypto.randomUUID()}`;
  const [result] = await pool.query(
    `INSERT INTO users
      (username, password, user_qq_number, nickname, avatar, user_group, create_time)
     VALUES (?, ?, ?, ?, ?, 'normal', NOW())
     ON DUPLICATE KEY UPDATE nickname = VALUES(nickname), avatar = VALUES(avatar)`,
    [
      `qq_${post.authorId}`,
      password,
      uin,
      post.authorNickname || `QQ用户${post.authorId}`,
      `https://q1.qlogo.cn/g?b=qq&nk=${post.authorId}&s=640`,
    ],
  );
  // ON DUPLICATE KEY 命中已有 username（同 QQ 号）时没有 insertId，再查一次
  if ((result as ResultSetHeader).insertId > 0) {
    return (result as ResultSetHeader).insertId;
  }
  const [row] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM users WHERE user_qq_number = ? LIMIT 1',
    [uin],
  );
  return row.length > 0 ? (row[0].id as number) : 0;
}

async function insertPendingPost(post: PendingPost): Promise<boolean> {
  try {
    const authorId = await upsertQqUser(post);
    const [result] = await pool.query(
      `INSERT INTO post_cards
        (author_id, title, content, post_type, view_count, praise_count,
         favorite_count, comment_count, share_count, is_deleted, is_anonymous,
         imgs_url, create_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        authorId,
        post.title,
        post.content,
        post.postType,
        post.viewCount,
        post.praiseCount,
        post.favoriteCount,
        post.commentCount,
        post.shareCount,
        post.isDeleted,
        post.isAnonymous,
        post.imgsUrl,
        new Date(post.createTime),
      ],
    );
    return (result as ResultSetHeader).affectedRows === 1;
  } catch (error) {
    console.error('[qq-sync] 导入帖子失败:', post.title, error);
    return false;
  }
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
  const { title, content, anonymous } = parsed.data;
  // JWT 载荷直接携带 userId，可直接作为 author_id 写入
  const authorId = await getCurrentUserJWTPid();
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

/**
 * 点赞 / 取消点赞（幂等切换）：
 * 以 user_praises 表中是否存在记录为准判断当前状态，已点赞则删除记录并计数 -1，否则插入并计数 +1。
 * praise_count 始终维护在 post_cards 表中，展示时直接取该字段，无需 COUNT 关系表。
 */
export async function handlePressPraise(postId: number) {
  const user = await requireAuth();
  const parsed = postIdSchema.safeParse(postId);
  if (!parsed.success) {
    return '帖子 ID 不合法';
  }
  const validPostId = parsed.data;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query<RowDataPacket[]>(
      'SELECT user_id FROM user_praises WHERE user_id = ? AND post_id = ?',
      [user.userId, validPostId],
    );
    const hasPraised = existing.length > 0;

    if (hasPraised) {
      await connection.query(
        'DELETE FROM user_praises WHERE user_id = ? AND post_id = ?',
        [user.userId, validPostId],
      );
      await connection.query(
        'UPDATE post_cards SET praise_count = GREATEST(praise_count - 1, 0) WHERE post_id = ?',
        [validPostId],
      );
    } else {
      const [result] = await connection.query<ResultSetHeader>(
        'UPDATE post_cards SET praise_count = praise_count + 1 WHERE post_id = ?',
        [validPostId],
      );
      if (result.affectedRows !== 1) {
        await connection.rollback();
        return '帖子不存在或已被删除';
      }
      await connection.query(
        'INSERT INTO user_praises (user_id, post_id) VALUES (?, ?)',
        [user.userId, validPostId],
      );
    }

    await connection.commit();
    return hasPraised ? '已取消点赞' : '点赞成功';
  } catch (error) {
    await connection.rollback();
    console.log('点赞错误', error);
    return '无法点赞，请稍后再试';
  } finally {
    connection.release();
  }
}

/**
 * 收藏 / 取消收藏（幂等切换）：
 * 逻辑与点赞一致，记录存 user_favorites 表，favorite_count 维护在 post_cards 表中。
 */
export async function handleToggleFavorite(postId: number) {
  const user = await requireAuth();
  const parsed = postIdSchema.safeParse(postId);
  if (!parsed.success) {
    return '帖子 ID 不合法';
  }
  const validPostId = parsed.data;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing] = await connection.query<RowDataPacket[]>(
      'SELECT user_id FROM user_favorites WHERE user_id = ? AND post_id = ?',
      [user.userId, validPostId],
    );
    const hasFavorited = existing.length > 0;

    if (hasFavorited) {
      await connection.query(
        'DELETE FROM user_favorites WHERE user_id = ? AND post_id = ?',
        [user.userId, validPostId],
      );
      await connection.query(
        'UPDATE post_cards SET favorite_count = GREATEST(favorite_count - 1, 0) WHERE post_id = ?',
        [validPostId],
      );
    } else {
      const [result] = await connection.query<ResultSetHeader>(
        'UPDATE post_cards SET favorite_count = favorite_count + 1 WHERE post_id = ?',
        [validPostId],
      );
      if (result.affectedRows !== 1) {
        await connection.rollback();
        return '帖子不存在或已被删除';
      }
      await connection.query(
        'INSERT INTO user_favorites (user_id, post_id) VALUES (?, ?)',
        [user.userId, validPostId],
      );
    }

    await connection.commit();
    return hasFavorited ? '已取消收藏' : '收藏成功';
  } catch (error) {
    await connection.rollback();
    console.log('收藏错误', error);
    return '无法收藏，请稍后再试';
  } finally {
    connection.release();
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
  const userinfo = await fetchUserById(user.userId);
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
