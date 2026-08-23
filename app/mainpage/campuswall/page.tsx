import PostCard from "@/app/ui/components/post-card";
import { fetchPosts } from "@/app/lib/actions"
import { PostCardProps } from "@/app/ui/components/post-card"

export default async function CampusWall() {
  const postCards = await fetchPosts()

  return (
    <div className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-7xl mx-auto">
        {postCards?.map((postCard) => (
          <PostCard
            key={postCard.postId}
            postId={postCard.postId}
            authorQQNumber={postCard.authorQQNumber}
            authorNickname={postCard.authorNickname}
            content={postCard.content}
            postType={postCard.postType}
            viewCount={postCard.viewCount}
            praiseCount={postCard.praiseCount}
            commentCount={postCard.commentCount}
            shareCount={postCard.shareCount}
            isDeleted={postCard.isDeleted}
            isAnonymous={postCard.isAnonymous}
            imgsUrl={postCard.imgsUrl}
            createTime={postCard.createTime}
          />
        ))}
      </div>
    </div>
  )
}