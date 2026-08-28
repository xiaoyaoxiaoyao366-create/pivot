import PostCard, { PostCardProps } from "@/app/ui/components/post-card";
import { fetchPosts, fetchFilteredPosts, fetchUserById } from "@/app/lib/dal";
import { getCurrentUserJWTP } from "@/auth";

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
  const postCards = await (query
    ? fetchFilteredPosts(query, currentUserId)
    : fetchPosts(currentUserId));
  const userinfo = await fetchUserById(currentUser?.userId ?? 0);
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
