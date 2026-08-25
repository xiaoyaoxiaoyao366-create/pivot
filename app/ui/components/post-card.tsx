"use client";

import Image from "next/image";

export interface PostCardProps {
  postId: number;
  title: string;
  authorQQNumber: number;
  authorNickname: string;
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date;
}

export default function PostCard({
  postId,
  title,
  authorQQNumber,
  authorNickname,
  content,
  postType,
  viewCount,
  praiseCount,
  commentCount,
  shareCount,
  isDeleted,
  isAnonymous,
  imgsUrl,
  createTime
}: PostCardProps) {
  // const [liked, setLiked] = useState(initialLiked);
  // const [favorited, setFavorited] = useState(initialFavorited);
  // const [likeCount, setLikeCount] = useState(initialLikes);

  // const handleLike = () => {
  //   setLiked(!liked);
  //   setLikeCount((prev) => (liked ? prev - 1 : prev + 1));
  // };

  return (
    <article className="group rounded-2xl bg-white p-5 shadow-sm transition-all duration-200 ease-out  hover:shadow-md">
      {/* 头部：作者信息 */}
      <header className="flex items-center gap-3">
        {/* <Image
          src={author.avatar}
          alt={author.name}
          width={40}
          height={40}
          className="rounded-full object-cover"
        /> */}
        <div className="flex flex-col">
          <div className="text-sm font-semibold text-[var(--color-brand-blue)]">{title}</div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-brand-blue)]">
            <span>{authorNickname}</span>
            <span className="text-xs font-normal text-slate-400">QQ:{authorQQNumber}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{createTime.toLocaleString()}</span>
          </div>
        </div>
      </header>

      {/* 内容区 */}
      <div className="mt-3 text-sm leading-relaxed text-slate-700">
        {content}
      </div>

      {/* 图片网格 */}
      {/* {images && images.length > 0 && (
        <div
          className={`mt-3 grid gap-2 ${images.length === 1
            ? "grid-cols-1"
            : images.length === 2
              ? "grid-cols-2"
              : "grid-cols-2 sm:grid-cols-3"
            }`}
        >
          {images.map((img, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-lg">
              <Image
                src={img}
                alt={`图片 ${i + 1}`}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          ))}
        </div>
      )} */}

      {/* 底部互动栏 */}
      <footer className="mt-4 flex items-center gap-6 border-t border-slate-100 pt-3">
        {/* 浏览量 */}
        <button
          // onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm transition-colors ${"text-slate-500 hover:text-[var(--color-brand-purple)]"
            }`}
        >
          <svg className="h-4 w-4" fill={"none"} viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <span>{viewCount}</span>
        </button>
        {/* 点赞 */}
        <button
          // onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm transition-colors ${"text-slate-500 hover:text-[var(--color-brand-purple)]"
            }`}
        >
          <svg className="h-4 w-4" fill={"none"} viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <span>{praiseCount}</span>
        </button>

        {/* 评论 */}
        <button className="flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-[var(--color-brand-blue)]">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span>{commentCount}</span>
        </button>

        {/* 收藏 */}
        <button
          // onClick={() => setFavorited(!favorited)}
          className={`flex items-center gap-1.5 text-sm transition-colors ${"text-slate-500 hover:text-[var(--color-brand-purple)]"
            }`}
        >
          <svg className="h-4 w-4" fill={"none"} viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
        </button>

        {/* 分享 */}
        <button className="ml-auto flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-[var(--color-brand-blue)]">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
        </button>
      </footer>
    </article>
  );
}