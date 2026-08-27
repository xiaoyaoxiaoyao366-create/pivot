import PostInfiniteList from '@/app/ui/campuswall/post-infinite-list';
import type { PostCardProps } from '@/app/ui/components/post-card';
import {
  POSTS_PAGE_SIZE,
  fetchFilteredPostsPage,
  fetchPostsPage,
} from '@/app/lib/dal';
import type { PostCardDB } from '@/app/lib/types';

function toPostCardProps(post: PostCardDB): PostCardProps {
  return {
    ...post,
    authorNickname:
      post.authorNickname ||
      post.authorUsername ||
      String(post.authorQQNumber) ||
      '未知用户',
  };
}

export default async function Table({
  query,
  openPostId,
}: {
  query: string;
  openPostId: number | null;
}) {
  const rows = query
    ? await fetchFilteredPostsPage(query, 0, POSTS_PAGE_SIZE)
    : await fetchPostsPage(0, POSTS_PAGE_SIZE);

  const initialPosts = rows.map(toPostCardProps);

  return (
    <PostInfiniteList
      initialPosts={initialPosts}
      query={query}
      openPostId={openPostId}
      pageSize={POSTS_PAGE_SIZE}
    />
  );
}
