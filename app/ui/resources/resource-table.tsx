import ResourceFeed from '@/app/ui/resources/resource-feed';
import { fetchSecondHandPosts } from '@/app/lib/dal';
import { getCurrentUserJWTP } from '@/auth';
import { mapSecondHandForClient } from '@/app/lib/utils';
import type { SecondHandCardProps } from '@/app/ui/components/second-hand-card';

export default async function ResourceTable({
  query,
  sellingType,
  postType,
}: {
  query: string;
  sellingType: string | null;
  postType: string | null;
}) {
  const currentUser = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(currentUser);
  const { posts, nextCursor } = await fetchSecondHandPosts({
    query,
    sellingType,
    postType,
  });

  const feedPosts: SecondHandCardProps[] = posts.map((post) =>
    mapSecondHandForClient(post, isLoggedIn),
  );

  return (
    <ResourceFeed
      key={`${query}|${sellingType ?? ''}|${postType ?? ''}`}
      initialPosts={feedPosts}
      initialCursor={nextCursor}
      query={query}
      sellingType={sellingType}
      postType={postType}
    />
  );
}
