'use server';

import pool from '@/app/lib/db';
import type { ResultSetHeader } from 'mysql2';
import { getCurrentUserJWTP } from '@/auth';
import { fetchSecondHandPosts } from '@/app/lib/dal';
import { mapSecondHandForClient } from '@/app/lib/utils';
import {
  fetchMoreSecondHandSchema,
  firstIssueMessage,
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
