import PostCard, { PostCardProps } from "@/app/ui/components/post-card";
import { fetchPosts, fetchFilteredPosts } from "@/app/lib/data";

export default async function Table({
  query,
  openPostId,
}: {
  query: string;
  openPostId: number | null;
}
) {
  const postCards = query ? await fetchFilteredPosts(query) : await fetchPosts();

  // nickname 由 fetchPosts/fetchFilteredPosts 的 LEFT JOIN 一次取回；
  // 查不到用户（作者已删除等）时为 null，这里兜底成用户名或默认文案
  const postsWithNickname: PostCardProps[] = postCards
    ? postCards.map((post) => ({
      ...post,
      authorNickname: post.authorNickname || post.authorUsername || String(post.authorQQNumber) || "未知用户",
    }))
    : [];

  // 将帖子按顺序分配到最短的列，实现瀑布流效果，（后期需要按照帖子实际的高度来进行排列）
  const columns: PostCardProps[][] = [[], [], []];
  const realColLength = [0, 0, 0]
  postsWithNickname?.forEach((post) => {
    // 每次都找到最短的那一列
    let minIdx = 0;
    for (let i = 0; i < 3; i++) {
      if (realColLength[minIdx] > realColLength[i]) {
        minIdx = i;
      }
    }
    columns[minIdx].push(post);
    if (post.content)
      realColLength[minIdx] += post.content.length
  });

  return (
    <div className="flex gap-4 items-start">
      {columns.map((col, colIndex) => (
        <div key={colIndex} className="flex-1 flex flex-col gap-4">
          {col.map((postCard) => (
            <PostCard key={postCard.postId} {...postCard} openPostId={openPostId} />
          ))}
        </div>
      ))}
    </div>
  );
}