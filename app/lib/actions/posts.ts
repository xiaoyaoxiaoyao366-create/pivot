'use server';

import pool from '@/app/lib/db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { revalidatePath } from 'next/cache';
import { requireAuth, getCurrentUserJWTPid, getCurrentUserJWTP } from '@/auth';
import { fetchUserById, fetchPosts, insertPost } from '@/app/lib/dal';
import { removePostImages, savePostImagesFromForm } from '@/app/lib/upload';
import type { ActionResult, FetchPostsResult, PostListCursor } from '@/app/lib/types';
import { mapPostCardForClient, parseImgsUrl } from '@/app/lib/utils';
import {
  createPostSchema,
  deletePostSchema,
  fetchMorePostsSchema,
  firstIssueMessage,
  formValues,
  postIdSchema,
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
  // JWT 载荷直接携带 userId，可直接作为 author_id 写入
  const authorId = await getCurrentUserJWTPid();
  if (!authorId) {
    return {
      success: false,
      message: '账号不存在，请重新登录后再试',
    };
  }
  const images = await savePostImagesFromForm(formData);
  if (!images.ok) {
    return {
      success: false,
      message: images.message,
    };
  }
  try {
    await insertPost({ authorId, title, content, anonymous, imgsUrl: images.imgsUrl });
    revalidatePath('/mainpage/campuswall');
    return {
      message: '帖子创建成功',
      success: true,
    };
  } catch (error) {
    // 入库失败时回滚已落盘的图片，避免留孤儿文件
    if (images.imgsUrl) await removePostImages(parseImgsUrl(images.imgsUrl));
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

export type FetchMorePostsResult = {
  posts: ReturnType<typeof mapPostCardForClient>[];
  nextCursor: PostListCursor | null;
};

/** 校园墙无限滚动：按游标拉取下一页 */
export async function fetchMorePosts(
  cursor: PostListCursor,
  query = '',
): Promise<FetchMorePostsResult> {
  const parsed = fetchMorePostsSchema.safeParse({ cursor, query });
  if (!parsed.success) {
    return { posts: [], nextCursor: null };
  }

  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  const currentUserId = currentUser?.userId ?? 0;

  const result: FetchPostsResult = await fetchPosts(
    currentUserId,
    parsed.data.query,
    parsed.data.cursor,
  );

  return {
    posts: result.posts.map((post) => mapPostCardForClient(post, isLoggedIn)),
    nextCursor: result.nextCursor,
  };
}
