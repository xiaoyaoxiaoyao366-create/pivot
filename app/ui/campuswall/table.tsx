import PostCard, { PostCardProps } from "@/app/ui/components/post-card";
import { fetchPosts, fetchFilteredPosts, fetchUserByUsername } from "@/app/lib/dal";
import { getCurrentUserJWT } from "@/auth";

export default async function Table({
  query,
  openPostId,
}: {
  query: string;
  openPostId: number | null;
}) {
  const [postCards, currentUser] = await Promise.all([
    query ? fetchFilteredPosts(query) : fetchPosts(),
    getCurrentUserJWT(),
  ]);
  const isLoggedIn = Boolean(currentUser);
  const userinfo = await fetchUserByUsername(currentUser?.username ?? '');
  const userGroup = userinfo?.user_group ?? null;
  const isAdmin = userGroup === 'admin';

  // nickname 由 fetchPosts/fetchFilteredPosts 的 LEFT JOIN 一次取回；
  // 查不到用户（作者已删除等）时为 null，这里兜底成用户名或默认文案
  const postsWithNickname: PostCardProps[] = postCards
    ? postCards.map((post) => ({
      ...post,
      authorNickname: post.authorNickname || post.authorUsername || "未知用户",
      hasAuthorQQ: Boolean(post.authorQQNumber && String(post.authorQQNumber).trim()),
      authorQQNumber: isLoggedIn ? post.authorQQNumber : '',
    }))
    : [];

  return (
    <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
      {postsWithNickname.map((postCard) => (
        <div key={postCard.postId} className="mb-4 break-inside-avoid">
          <PostCard {...postCard} openPostId={openPostId} isAdmin={isAdmin} />
        </div>
      ))}
    </div>
  );
}
