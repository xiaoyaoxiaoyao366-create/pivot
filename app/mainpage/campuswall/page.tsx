import PostCard from "@/app/ui/components/post-card";
import { fetchPosts } from "@/app/lib/actions"

export default async function CampusWall() {
  const postCards = await fetchPosts()

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-7xl mx-auto">
        {postCards?.map((postCard) => (
          <PostCard key={postCard.postId} {...postCard} />
        ))}
      </div>
    </div>
  )
}