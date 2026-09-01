import { notFound } from 'next/navigation';
import { requireAuth } from '@/auth';
import { fetchUserById, fetchPraisedPostsByUser, fetchFavoritedPostsByUser } from '@/app/lib/dal';
import { mapPostCardForClient } from '@/app/lib/utils';
import type { User } from '@/app/lib/types/user';
import ProfileView from '@/app/ui/profile/profile-view';

export default async function ProfilePage() {
  const { userId } = await requireAuth('/mainpage/profile');
  const user: User | null = await fetchUserById(userId);
  if (!user) notFound();

  const [praisedPosts, favoritedPosts] = await Promise.all([
    fetchPraisedPostsByUser(userId),
    fetchFavoritedPostsByUser(userId),
  ]);
  const isAdmin = user.user_group === 'admin';

  return (
    <ProfileView
      user={user}
      praisedPosts={praisedPosts.map((post) => mapPostCardForClient(post, true))}
      favoritedPosts={favoritedPosts.map((post) => mapPostCardForClient(post, true))}
      isAdmin={isAdmin}
    />
  );
}
