import PostCard from "@/app/ui/components/post-card";
import { fetchPosts, fetchFilteredPosts } from "@/app/lib/data";

export default async function Table({
  query,
}: {
  query: string;
}
) {
  const postCards = query ? await fetchFilteredPosts(query) : await fetchPosts();
  return (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {postCards?.map((postCard) => (
      <PostCard key={postCard.postId} {...postCard} />
    ))}
  </div>)
}