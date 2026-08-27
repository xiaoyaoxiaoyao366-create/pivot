'use client';

import PostModal from '@/app/ui/components/post-modal';
import PostBody from '@/app/ui/components/post-body';
import PraiseButton from '@/app/ui/components/praise-button';
import { usePostModal } from '@/app/hooks/use-post-modal';
import { displayCount } from '@/app/lib/utils';

export interface PostCardProps {
  postId: number;
  title: string;
  authorUsername: string;
  authorNickname: string;
  authorQQNumber: number;
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date | string;
  openPostId?: number | null;
}

export default function PostCard({
  postId,
  title,
  authorNickname,
  authorQQNumber,
  content,
  postType,
  viewCount,
  praiseCount,
  commentCount,
  shareCount,
  isAnonymous,
  createTime,
  openPostId,
}: PostCardProps) {
  // 弹窗状态机：挂载/可见性、正反面、评论加载、URL 同步全部收在 hook 内
  const modal = usePostModal({ postId, initialCommentCount: commentCount, openPostId });

  // 弹窗正面复用与列表卡片一致的帖子正文
  const renderPostBody = () => (
    <PostBody
      title={title}
      authorNickname={authorNickname}
      authorQQNumber={authorQQNumber}
      content={content}
      postType={postType}
      isAnonymous={isAnonymous}
      createTime={createTime}
    />
  );

  return (
    <>
      {/* —— 列表中的卡片（正常态） —— */}
      <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)]">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[var(--color-brand-purple)] to-[var(--color-brand-blue)] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />

        {renderPostBody()}

        <footer className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-3 text-slate-400">
          <span className="mr-auto inline-flex items-center gap-1.5 px-1.5 text-xs">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.964-7.178z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{displayCount(viewCount)}</span>
          </span>

          <PraiseButton postId={postId} praiseCount={praiseCount} />

          {/* 评论按钮：打开翻牌面板 */}
          <button
            type="button"
            onClick={modal.open}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
            </svg>
            <span>{displayCount(modal.commentCount)}</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
            </svg>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
            </svg>
            <span>{displayCount(shareCount)}</span>
          </button>
        </footer>
      </article>

      {/* —— 展开后的居中翻牌面板 —— */}
      {modal.mounted && (
        <PostModal
          postId={postId}
          visible={modal.visible}
          onClose={modal.close}
          showFront={modal.showFront}
          onFlipToBack={modal.flipToBack}
          onFlipToFront={modal.flipToFront}
          commentCount={modal.commentCount}
          comments={modal.comments}
          loading={modal.commentsLoading}
          renderPostBody={renderPostBody}
          onCommentPosted={modal.reloadComments}
        />
      )}
    </>
  );
}
