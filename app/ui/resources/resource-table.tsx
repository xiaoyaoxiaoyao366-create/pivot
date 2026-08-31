import ResourceFeed from '@/app/ui/resources/resource-feed';
import { fetchSecondHandPosts } from '@/app/lib/dal';
import { getCurrentUserJWTP } from '@/auth';
import { mapSecondHandForClient } from '@/app/lib/utils';
import type { SecondHandCardProps } from '@/app/ui/components/second-hand-card';
import type { ResourceFiltersValue } from '@/app/ui/resources/resource-filters-context';

/** 服务端拉首屏数据；筛选条件经页面 Provider 下发给 Feed，此处仍需 filters 做服务端查询 */
export default async function ResourceTable({
  filters,
}: {
  filters: ResourceFiltersValue;
}) {
  const { query, sellingType, postType, priceNegotiable, minPriceCent, maxPriceCent } =
    filters;

  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  const { posts, nextCursor } = await fetchSecondHandPosts(filters);

  const feedPosts: SecondHandCardProps[] = posts.map((post) =>
    mapSecondHandForClient(post, isLoggedIn),
  );

  return (
    <ResourceFeed
      key={`${query}|${sellingType ?? ''}|${postType ?? ''}|${priceNegotiable}|${minPriceCent ?? ''}|${maxPriceCent ?? ''}`}
      initialPosts={feedPosts}
      initialCursor={nextCursor}
    />
  );
}
