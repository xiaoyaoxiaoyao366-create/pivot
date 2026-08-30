import ResourceFeed from '@/app/ui/resources/resource-feed';
import { ResourceFiltersProvider } from '@/app/ui/resources/resource-filters-context';
import { fetchSecondHandPosts } from '@/app/lib/dal';
import { getCurrentUserJWTP } from '@/auth';
import { mapSecondHandForClient } from '@/app/lib/utils';
import type { SecondHandCardProps } from '@/app/ui/components/second-hand-card';
import type { ResourceFiltersValue } from '@/app/ui/resources/resource-filters-context';

export default async function ResourceTable(filters: ResourceFiltersValue) {
  const { query, sellingType, postType, priceNegotiable, minPriceCent, maxPriceCent } =
    filters;

  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  const { posts, nextCursor } = await fetchSecondHandPosts(filters);

  const feedPosts: SecondHandCardProps[] = posts.map((post) =>
    mapSecondHandForClient(post, isLoggedIn),
  );

  return (
    <ResourceFiltersProvider value={filters}>
      <ResourceFeed
        key={`${query}|${sellingType ?? ''}|${postType ?? ''}|${priceNegotiable}|${minPriceCent ?? ''}|${maxPriceCent ?? ''}`}
        initialPosts={feedPosts}
        initialCursor={nextCursor}
      />
    </ResourceFiltersProvider>
  );
}
