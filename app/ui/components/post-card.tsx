"use client";

import { handlePressPraise } from '@/app/lib/actions'
import { fetchPostComments } from '@/app/lib/data'
import { formatPostTime, displayCount, toDate } from '@/app/lib/utils'
import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import PostModal, { type PostComment } from '@/app/ui/components/post-modal'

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
  authorQQNumber,
  authorNickname,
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
  // —— 点赞相关状态 ——
  const [isPraised, setIsPraised] = useState(false);
  const [localPraiseCount, setLocalPraiseCount] = useState(praiseCount);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const praiseBtnRef = useRef<HTMLButtonElement>(null);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTogglePraise = (e: React.MouseEvent<HTMLButtonElement>) => {
    // 计算光标相对于按钮的位置，作为涟漪扩散的起点
    const rect = praiseBtnRef.current?.getBoundingClientRect();
    if (rect) {
      if (rippleTimer.current) clearTimeout(rippleTimer.current);
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, id: Date.now() });
      rippleTimer.current = setTimeout(() => setRipple(null), 600);
    }
    setIsPraised((prev) => !prev);
    setLocalPraiseCount((prev) => (isPraised ? prev - 1 : prev + 1));
    handlePressPraise(postId, isPraised);
  };

  const router = useRouter();
  const searchParams = useSearchParams();

  // —— 评论翻牌相关状态 ——
  // 面板是否挂载到 DOM（用于启用退出动画：先过渡再卸载）
  const [modalMounted, setModalMounted] = useState(false);
  // 面板是否处于可见态（驱动进入/退出过渡）
  const [modalVisible, setModalVisible] = useState(false);
  // false = 背面（评论），true = 正面（原帖）
  const [showFront, setShowFront] = useState(false);
  // 延迟卸载的定时器，避免快速开关时面板被误卸载
  const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 从后端拉取的评论列表
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const loadComments = async () => {
    setCommentsLoading(true);
    try {
      const list = await fetchPostComments(postId);
      setComments(list);
    } catch (error) {
      console.error('加载评论失败', error);
    } finally {
      setCommentsLoading(false);
    }
  };

  const buildQueryString = (nextPostId: number | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextPostId === null) {
      params.delete('postId');
    } else {
      params.set('postId', String(nextPostId));
    }
    const queryString = params.toString();
    return queryString ? `?${queryString}` : '';
  };

  // 仅控制 modal 内部状态，不操作 URL
  const mountModal = () => {
    setShowFront(false);
    if (unmountTimer.current) clearTimeout(unmountTimer.current);
    setModalMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setModalVisible(true));
    });
    loadComments();
  };

  const unmountModal = () => {
    setModalVisible(false);
    unmountTimer.current = setTimeout(() => setModalMounted(false), 300);
  };

  const openComments = () => {
    mountModal();
    router.push(`/mainpage/campuswall${buildQueryString(postId)}`, { scroll: false });
  };

  const closeComments = () => {
    unmountModal();
    router.push(`/mainpage/campuswall${buildQueryString(null)}`, { scroll: false });
  };

  const flipToFront = () => setShowFront(true);
  const flipToBack = () => setShowFront(false);

  // 打开时锁定页面滚动 + ESC 关闭
  useEffect(() => {
    if (!modalMounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeComments();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [modalMounted]);

  // URL 中存在 postId 且匹配当前卡片时自动展开，不匹配时关闭
  useEffect(() => {
    if (openPostId === postId && !modalMounted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      mountModal();
    }
    if (openPostId !== postId && modalMounted) {
      unmountModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPostId, postId]);

  const anonymous = Boolean(isAnonymous);
  const displayName = anonymous ? "匿名用户" : authorNickname || "未知用户";
  const initial = displayName.trim().charAt(0) || "匿";
  const body = content?.trim() || "";
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();

  // 帖子原文内容（列表正面与翻牌正面共用）
  const renderPostBody = () => (
    <>
      <header className="flex items-start gap-3">
        <div
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] text-sm font-semibold text-[var(--color-brand-deep-purple)] ring-1 ring-[var(--color-brand-purple)]/15"
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-[var(--color-charcoal)]">
              {displayName}
            </span>
            {!anonymous && authorQQNumber ? (
              <span className="truncate text-xs text-slate-400">QQ {authorQQNumber}</span>
            ) : null}
            {postType ? (
              <span className="ml-auto shrink-0 rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                {postType}
              </span>
            ) : null}
          </div>
          <time className="mt-0.5 block text-xs text-slate-400" dateTime={createdAtIso}>
            {formatPostTime(createTime)}
          </time>
        </div>
      </header>

      <div className="mt-4">
        {title ? (
          <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-[var(--color-navy-deep)]">
            {title}
          </h3>
        ) : null}

        {body ? (
          <p className={`whitespace-pre-wrap text-sm leading-relaxed text-slate-600 ${title ? "mt-2" : ""}`}>
            {body}
          </p>
        ) : (
          <p className={`text-sm italic text-slate-400 ${title ? "mt-2" : ""}`}>暂无正文</p>
        )}
      </div>
    </>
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

          <button
            ref={praiseBtnRef}
            type="button"
            className="relative inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)] cursor-pointer"
            onClick={handleTogglePraise}
          >
            {ripple && (
              <span
                key={ripple.id}
                className={`pointer-events-none absolute rounded-full bg-[var(--color-brand-purple)] ${isPraised ? 'animate-ripple-fast' : 'animate-ripple-fast-back'}`}
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: 8,
                  height: 8,
                  marginLeft: -4,
                  marginTop: -4,
                }}
                aria-hidden
              />
            )}
            <svg className="h-4 w-4" fill={isPraised ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
            </svg>
            <span>{displayCount(localPraiseCount)}</span>
          </button>

          {/* 评论按钮：打开翻牌面板 */}
          <button
            type="button"
            onClick={openComments}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
            </svg>
            <span>{displayCount(commentCount)}</span>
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
      {modalMounted && (
        <PostModal
          postId={postId}
          visible={modalVisible}
          onClose={closeComments}
          showFront={showFront}
          onFlipToBack={flipToBack}
          onFlipToFront={flipToFront}
          commentCount={commentCount}
          comments={comments}
          loading={commentsLoading}
          renderPostBody={renderPostBody}
        />
      )}
    </>
  );
}