'use server';

import pool from '@/app/lib/db';
import type { ResultSetHeader } from 'mysql2';
import { revalidatePath } from 'next/cache';
import { getCurrentUserJWTP, getCurrentUserJWTPid, requireAuth } from '@/auth';
import { fetchSecondHandPosts, insertSecondHandPost } from '@/app/lib/dal';
import { removePostImages, savePostImagesFromForm } from '@/app/lib/upload';
import { mapSecondHandForClient, parseImgsUrl } from '@/app/lib/utils';
import {
  createSecondHandPostSchema,
  fetchMoreSecondHandSchema,
  firstIssueMessage,
  formValues,
  shareSecondHandPostSchema,
} from '@/app/lib/validations';
import type { ActionResult, FetchSecondHandResult, SecondHandListCursor } from '@/app/lib/types';

export type FetchMoreSecondHandResult = {
  posts: ReturnType<typeof mapSecondHandForClient>[];
  nextCursor: SecondHandListCursor | null;
};

/** 二手资源无限滚动：按游标拉取下一页 */
export async function fetchMoreSecondHandPosts(
  cursor: SecondHandListCursor,
  query = '',
  sellingType: string | null = null,
  postType: string | null = null,
  priceNegotiable = false,
  minPriceCent: number | null = null,
  maxPriceCent: number | null = null,
): Promise<FetchMoreSecondHandResult> {
  const parsed = fetchMoreSecondHandSchema.safeParse({
    cursor,
    query,
    sellingType: sellingType ?? undefined,
    postType: postType ?? undefined,
    priceNegotiable,
    minPriceCent,
    maxPriceCent,
  });
  if (!parsed.success) {
    return { posts: [], nextCursor: null };
  }

  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);

  const result: FetchSecondHandResult = await fetchSecondHandPosts(
    {
      query: parsed.data.query,
      sellingType: parsed.data.sellingType,
      postType: parsed.data.postType,
      priceNegotiable: parsed.data.priceNegotiable,
      minPriceCent: parsed.data.minPriceCent,
      maxPriceCent: parsed.data.maxPriceCent,
    },
    parsed.data.cursor,
  );

  return {
    posts: result.posts.map((post) => mapSecondHandForClient(post, isLoggedIn)),
    nextCursor: result.nextCursor,
  };
}

/** 站内用户发布二手帖（对齐 createPost：鉴权 → Zod → DAL 写入 → 刷新列表） */
export async function createSecondHandPost(formData: FormData): Promise<ActionResult> {
  await requireAuth();
  // 解析表单数据
  const parsed = createSecondHandPostSchema.safeParse(formValues(formData));
  // 如果解析失败，返回错误信息
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '发布失败'),
    };
  }
  // 获取用户信息
  const authorId = await getCurrentUserJWTPid();
  // 如果用户信息不存在，返回错误信息
  if (!authorId) {
    return {
      success: false,
      message: '账号不存在，请重新登录后再试',
    };
  }

  // 解析并保存图片，如果没有保存成功，就弹出错误消息
  const images = await savePostImagesFromForm(formData);
  if (!images.ok) {
    return { success: false, message: images.message };
  }

  try {
    // 操作数据库，插入二手贴
    await insertSecondHandPost({ authorId, ...parsed.data, imgsUrl: images.imgsUrl });
    // 刷新二手资源页面
    revalidatePath('/mainpage/resources');
    // 返回成功信息
    return { success: true, message: '发布成功' };
  } catch (error) {
    // 入库失败时回滚已落盘的图片，避免留孤儿文件
    if (images.imgsUrl) await removePostImages(parseImgsUrl(images.imgsUrl));
    console.error('发布二手帖错误', error);
    return { success: false, message: '数据库错误：无法发布二手帖！' };
  }
}

/** 累计二手帖分享次数；链接复制在客户端 ShareButton 完成 */
export async function shareSecondHandPost(postId: number): Promise<ActionResult> {
  const parsed = shareSecondHandPostSchema.safeParse({ postId });
  if (!parsed.success) {
    return {
      success: false,
      message: firstIssueMessage(parsed.error, '分享失败'),
    };
  }

  try {
    const [result] = await pool.query(
      'UPDATE second_hand_posts SET share_count = share_count + 1 WHERE post_id = ?',
      [parsed.data.postId],
    );
    const updateResult = result as ResultSetHeader;
    if (updateResult.affectedRows === 1) {
      return { success: true, message: '分享成功' };
    }
    return { success: false, message: '分享失败' };
  } catch (error) {
    console.error('二手帖分享错误', error);
    return { success: false, message: '分享失败' };
  }
}
