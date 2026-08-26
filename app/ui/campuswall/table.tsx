import PostCard, { PostCardProps } from "@/app/ui/components/post-card";
import { fetchPosts, fetchFilteredPosts, getNickname } from "@/app/lib/data";

export default async function Table({
  query,
  openPostId,
}: {
  query: string;
  openPostId: number | null;
}
) {
  const postCards = query ? await fetchFilteredPosts(query) : await fetchPosts();

  // 并行查询每个作者的昵称，避免在客户端组件中调用服务端函数
  const postsWithNickname = postCards
    ? await Promise.all(
      postCards.map(async (post) => ({
        ...post,
        authorNickname: post.authorUsername ? await getNickname(post.authorUsername) : post.authorUsername,
      }))
    )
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