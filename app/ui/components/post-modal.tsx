import { formatPostTime, displayCount } from "@/app/lib/utils";
import type { ReactNode } from "react";
import CreatePostCommentForm from '@/app/ui/components/create-comment-form'
import ShareButton from '@/app/ui/components/share-button';
import PraiseButton from '@/app/ui/components/praise-button';
import BookmarkButton from '@/app/ui/components/bookmark-button';
// 评论数据结构（由服务端 fetchPostComments 返回后注入）
export interface PostComment {
  postId: number;
  commentId: number;
  username: string;
  nickname: string;
  content: string;
  createTime: Date | string;
}

interface PostModalProps {
  postId: number;
  viewCount: number;
  praiseCount: number;
  shareCount: number;
  /** 当前用户是否已点赞 / 已收藏（服务端查询，0/1） */
  isPraised: number;
  isFavorited: number;
  visible: boolean;
  onClose: () => void;
  showFront: boolean;
  onFlipToBack: () => void;
  onFlipToFront: () => void;
  commentCount: number;
  comments: PostComment[];
  loading: boolean;
  renderPostBody: (headerActions?: ReactNode) => ReactNode;
  onCommentPosted?: () => void;
}

export default function PostModal({
  postId,
  viewCount,
  praiseCount,
  shareCount,
  isPraised,
  isFavorited,
  visible,
  onClose,
  showFront,
  onFlipToBack,
  onFlipToFront,
  commentCount,
  comments,
  loading,
  renderPostBody,
  onCommentPosted,
}: PostModalProps) {
  return (
    <div className={`fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {/* 背景半透明遮罩，点击关闭（不 blur 内容） */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden
      />

      {/* 3D 翻转容器：桌面保留透视翻转；移动端去掉 3D/scale，避免 GPU 栅格化导致内容发糊 */}
      <div className={`post-modal-scene relative flex w-full max-w-lg items-center md:[perspective:1200px] transition-transform duration-300 ${visible ? 'scale-100' : 'scale-90'}`}>
        <div
          className="post-modal-flip relative w-full max-h-[calc(100dvh-1.5rem)] md:transition-transform md:duration-500 md:[transform-style:preserve-3d]"
          style={{ transform: `rotateX(${showFront ? 0 : 180}deg)` }}
        >
          {/* 正面：原帖内容 */}
          <div className={`post-modal-face relative flex max-h-[calc(100dvh-1.5rem)] min-h-0 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:min-h-[25rem] md:[backface-visibility:hidden] ${showFront ? '' : 'max-md:hidden'}`}>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
              {renderPostBody(
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-400 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-600 cursor-pointer"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>,
              )}
            </div>

            <footer className="mt-auto flex flex-wrap items-center gap-1 border-t border-slate-100 px-4 py-3 sm:px-5 text-slate-400">
              <span className="mr-auto inline-flex items-center gap-1.5 px-1.5 text-xs">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.964-7.178z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{displayCount(viewCount)}</span>
              </span>

              <PraiseButton postId={postId} praiseCount={praiseCount} isPraised={isPraised} />

              <button
                type="button"
                onClick={onFlipToBack}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
                </svg>
                <span>{displayCount(commentCount)}</span>
              </button>

              <BookmarkButton postId={postId} isFavorited={isFavorited} />

              <ShareButton postId={postId} shareCount={shareCount} />
            </footer>
          </div>

          {/* 背面：评论区 */}
          <div className={`post-modal-face absolute inset-0 flex max-h-[calc(100dvh-1.5rem)] min-h-0 flex-col overflow-hidden rounded-2xl bg-white p-4 shadow-2xl sm:p-5 md:[backface-visibility:hidden] md:[transform:rotateX(180deg)] ${showFront ? 'max-md:hidden' : 'max-md:relative max-md:inset-auto'}`}>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-400 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-600 cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="mb-3 flex items-center justify-between pr-8">
              <h3 className="text-base font-semibold text-[var(--color-navy-deep)]">
                评论 {commentCount > 0 ? displayCount(commentCount) : ''}
              </h3>
              <button
                type="button"
                onClick={onFlipToFront}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--color-brand-blue)] transition-colors hover:bg-sky-50 cursor-pointer"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 9l7 6 7-6" />
                </svg>
                查看原帖
              </button>
            </div>

            {/* 评论列表 */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex h-full items-center justify-center py-10 text-sm text-slate-400">
                  评论加载中...
                </div>
              ) : comments.length > 0 ? (
                <ul className="space-y-3">
                  {comments.map((c) => (
                    <li key={c.commentId} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--color-charcoal)]">
                          {c.nickname || c.username}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatPostTime(c.createTime)}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{c.content}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                  <svg className="h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
                  </svg>
                  <p className="text-sm text-slate-400">暂无评论，快来抢沙发</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ">
              <CreatePostCommentForm postId={postId} onCommentPosted={onCommentPosted} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}