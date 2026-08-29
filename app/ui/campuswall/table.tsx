import PostFeed from '@/app/ui/campuswall/post-feed';
import { fetchPosts, fetchPostById, fetchUserById } from '@/app/lib/dal';
import { getCurrentUserJWTP } from '@/auth';
import { mapPostCardForClient } from '@/app/lib/utils';
import type { PostCardProps } from '@/app/ui/components/post-card';

export default async function Table({
  query,
  openPostId,
}: {
  query: string;
  openPostId: number | null;
}) {
  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  // 传入当前用户 id，查询直接带出该用户对每帖的点赞/收藏状态（未登录传 0）
  const currentUserId = currentUser?.userId ?? 0;
  const { posts, nextCursor } = await fetchPosts(currentUserId, query);

  // 深链打开的帖子若不在第一页，单独查出并置于列表前，避免弹窗打不开
  let pagePosts = posts;
  if (openPostId && !posts.some((p) => p.postId === openPostId)) {
    const opened = await fetchPostById(openPostId, currentUserId);
    if (opened) {
      pagePosts = [opened, ...posts];
    }
  }

  const userinfo = await fetchUserById(currentUser?.userId ?? 0);
  const userGroup = userinfo?.user_group ?? null;
  const isAdmin = userGroup === 'admin';

  const postsWithNickname: Omit<PostCardProps, 'openPostId' | 'isAdmin'>[] = pagePosts.map(
    (post) => mapPostCardForClient(post, isLoggedIn),
  );

  return (
    <PostFeed
      key={query}
      initialPosts={postsWithNickname}
      initialCursor={nextCursor}
      query={query}
      openPostId={openPostId}
      isAdmin={isAdmin}
    />
  );
}
