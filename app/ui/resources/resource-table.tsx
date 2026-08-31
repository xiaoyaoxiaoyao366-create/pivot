import ResourceFeed from '@/app/ui/resources/resource-feed';
import { fetchSecondHandPostById, fetchSecondHandPosts } from '@/app/lib/dal';
import { getCurrentUserJWTP } from '@/auth';
import { mapSecondHandForClient } from '@/app/lib/utils';
import type { SecondHandCardProps } from '@/app/ui/components/second-hand-card';
import type { ResourceFiltersValue } from '@/app/ui/resources/resource-filters-context';

type FeedPost = Omit<SecondHandCardProps, 'openSecondHandPostId'>;

/** 服务端拉首屏数据；筛选条件经页面 Provider 下发给 Feed，此处仍需 filters 做服务端查询 */
export default async function ResourceTable({
  filters,
  openSecondHandPostId,
}: {
  filters: ResourceFiltersValue;
  openSecondHandPostId: number | null;
}) {
  const { query, sellingType, postType, priceNegotiable, minPriceCent, maxPriceCent } =
    filters;

  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  const { posts, nextCursor } = await fetchSecondHandPosts(filters);

  let pagePosts = posts;
  if (openSecondHandPostId && !posts.some((p) => p.postId === openSecondHandPostId)) {
    const opened = await fetchSecondHandPostById(openSecondHandPostId);
    if (opened) {
      pagePosts = [opened, ...posts];
    }
  }

  const feedPosts: FeedPost[] = pagePosts.map((post) => ({
    ...mapSecondHandForClient(post, isLoggedIn),
    shareCount: Number(post.shareCount ?? 0),
  }));

  return (
    <ResourceFeed
      key={`${query}|${sellingType ?? ''}|${postType ?? ''}|${priceNegotiable}|${minPriceCent ?? ''}|${maxPriceCent ?? ''}`}
      initialPosts={feedPosts}
      initialCursor={nextCursor}
      openSecondHandPostId={openSecondHandPostId}
    />
  );
}
