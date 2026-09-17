'use client';

import PostModal from '@/app/ui/components/post-modal';
import PostBody from '@/app/ui/components/post-body';
import PraiseButton from '@/app/ui/components/praise-button';
import ShareButton from '@/app/ui/components/share-button';
import BookmarkButton from '@/app/ui/components/bookmark-button';
import { usePostModal } from '@/app/hooks/use-post-modal';
import { incrementViewCount, deletePost } from '@/app/lib/actions';
import { displayCount } from '@/app/lib/utils';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { TrashIcon } from '@heroicons/react/24/outline';

export interface PostCardProps {
  postId: number;
  title: string;
  authorUsername: string;
  authorNickname: string;
  authorQQNumber: string | number;
  authorAvatar: string | null;
  hasAuthorQQ: boolean;
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  /** 当前用户是否已点赞 / 已收藏（服务端查询，0/1；未登录为 0） */
  isPraised: number;
  isFavorited: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date | string;
  openPostId?: number | null;
  /** 当前登录用户是否为管理员（决定是否渲染删除按钮） */
  isAdmin?: boolean;
  /** 同页重复帖只让一张卡挂弹窗 */
  ownsModal?: boolean;
}

export default function PostCard({
  postId,
  title,
  authorNickname,
  authorQQNumber,
  authorAvatar,
  hasAuthorQQ,
  content,
  postType,
  viewCount,
  praiseCount,
  commentCount,
  shareCount,
  isPraised,
  isFavorited,
  isAnonymous,
  imgsUrl,
  createTime,
  openPostId,
  isAdmin = false,
  ownsModal = true,
}: PostCardProps) {
  const router = useRouter();
  // 弹窗状态机：挂载/可见性、正反面、评论加载、URL 同步全部收在 hook 内
  const modal = usePostModal({
    postId,
    initialCommentCount: commentCount,
    openPostId,
    ownsModal,
  });

  // 浏览数本地副本：点眼睛图标时乐观 +1，弹窗内展示同一个值
  const [currentViewCount, setCurrentViewCount] = useState(viewCount);
  // 删除中的加载态与乐观隐藏标记
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);

  // 管理员删除：确认后乐观隐藏卡片，失败则恢复并提示
  const handleDelete = async () => {
    if (isDeleting || !window.confirm('确定要删除这条帖子吗？')) return;
    setIsDeleting(true);
    setIsRemoved(true);
    const result = await deletePost(postId);
    if (result.success) {
      router.refresh();
    } else {
      setIsRemoved(false);
      setIsDeleting(false);
      window.alert(result.message);
    }
  };

  // 眼睛图标：打开弹窗正面并累计浏览数（弹窗内的眼睛仅展示，不触发计数）
  const handleViewPost = async () => {
    modal.openFront();
    setCurrentViewCount((count) => count + 1);
    const result = await incrementViewCount(postId);
    if (!result.success) {
      setCurrentViewCount((count) => count - 1);
    }
  };

  const postBodyProps = {
    title,
    authorNickname,
    authorAvatar,
    authorQQNumber,
    hasAuthorQQ,
    content,
    postType,
    isAnonymous,
    imgsUrl,
    createTime,
  };

  // 弹窗正面展示完整正文（不截断），使用 modal 变体样式
  const renderPostBody = (headerActions?: ReactNode) => (
    <PostBody {...postBodyProps} variant="modal" headerActions={headerActions} />
  );

  if (isRemoved) return null;

  return (
    <>
      {/* —— 列表中的卡片（正常态） —— */}
      <article
        role="button"
        onClick={handleViewPost}
        className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:scale-101 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)] sm:p-5 cursor-pointer">

        <PostBody {...postBodyProps} expandable onExpand={modal.openFront} />

        <footer className="mt-4 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-3 text-slate-400">
          <button
            aria-label="看过的人"
            className="mr-auto inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition-colors hover:text-[var(--color-brand-purple)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.964-7.178z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{displayCount(currentViewCount)}</span>
          </button>

          <PraiseButton postId={postId} praiseCount={praiseCount} isPraised={isPraised} />

          {/* 评论按钮：打开翻牌面板背面（评论区），阻止冒泡以免触发卡片的 openFront */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              modal.open();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
            </svg>
            <span>{displayCount(modal.commentCount)}</span>
          </button>

          <BookmarkButton postId={postId} isFavorited={isFavorited} />

          <ShareButton postId={postId} shareCount={shareCount} />

          {/* 管理员删除按钮 */}
          {isAdmin && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete();
              }}
              disabled={isDeleting}
              aria-label="删除帖子"
              title="删除帖子"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          )}
        </footer>
      </article>

      {/* —— 展开后的居中翻牌面板 —— */}
      {modal.mounted && (
        <PostModal
          postId={postId}
          viewCount={currentViewCount}
          praiseCount={praiseCount}
          shareCount={shareCount}
          isPraised={isPraised}
          isFavorited={isFavorited}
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
