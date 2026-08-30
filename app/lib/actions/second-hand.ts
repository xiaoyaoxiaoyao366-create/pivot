'use server';

import { getCurrentUserJWTP } from '@/auth';
import { fetchSecondHandPosts } from '@/app/lib/dal';
import { mapSecondHandForClient } from '@/app/lib/utils';
import { fetchMoreSecondHandSchema } from '@/app/lib/validations';
import type { FetchSecondHandResult, SecondHandListCursor } from '@/app/lib/types';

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
): Promise<FetchMoreSecondHandResult> {
  const parsed = fetchMoreSecondHandSchema.safeParse({
    cursor,
    query,
    sellingType: sellingType ?? undefined,
    postType: postType ?? undefined,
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
    },
    parsed.data.cursor,
  );

  return {
    posts: result.posts.map((post) => mapSecondHandForClient(post, isLoggedIn)),
    nextCursor: result.nextCursor,
  };
}
