'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { fetchPostComments } from '@/app/lib/actions';
import type { PostComment } from '@/app/ui/components/post-modal';
import {
  buildModalQueryString,
  useLockScrollOnEscape,
  useModalPresence,
} from '@/app/hooks/use-modal-presence';

interface UsePostModalOptions {
  postId: number;
  /** 服务端下发的评论数（作为初始值，加载后以实际列表长度为准） */
  initialCommentCount: number;
  /** URL ?postId= 查询参数解析值，用于分享链接直达与前进/后退同步 */
  openPostId?: number | null;
}

// 帖子翻牌弹窗的状态机：挂载/可见性、正反面、评论加载、URL 同步、ESC 关闭、滚动锁定
export function usePostModal({ postId, initialCommentCount, openPostId }: UsePostModalOptions) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mounted, visible, show: showPresence, hide } = useModalPresence();

  // false = 背面（评论），true = 正面（原帖）
  const [showFront, setShowFront] = useState(false);
  // 从后端拉取的评论列表
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentCount, setCommentCount] = useState(initialCommentCount);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCommentCount(initialCommentCount);
  }, [initialCommentCount]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const list = await fetchPostComments(postId);
      setComments(list);
      setCommentCount(list.length);
    } catch (error) {
      console.error('加载评论失败', error);
    } finally {
      setCommentsLoading(false);
    }
  }, [postId]);

  const buildQueryString = useCallback(
    (nextPostId: number | null) => buildModalQueryString(searchParams, 'postId', nextPostId),
    [searchParams],
  );

  // 仅控制 modal 内部状态，不操作 URL
  // front=true 显示原帖正面（分享链接直达）；false 显示评论背面（点评论按钮）
  const show = useCallback((front = false) => {
    setShowFront(front);
    showPresence();
    loadComments();
  }, [showPresence, loadComments]);

  const openAt = useCallback((front: boolean) => {
    show(front);
    router.push(`/mainpage/campuswall${buildQueryString(postId)}`, { scroll: false });
  }, [show, router, buildQueryString, postId]);

  const open = useCallback(() => openAt(false), [openAt]);
  const openFront = useCallback(() => openAt(true), [openAt]);

  const close = useCallback(() => {
    hide();
    router.push(`/mainpage/campuswall${buildQueryString(null)}`, { scroll: false });
  }, [hide, router, buildQueryString]);

  const flipToFront = useCallback(() => setShowFront(true), []);
  const flipToBack = useCallback(() => setShowFront(false), []);

  useLockScrollOnEscape(mounted, close);

  // URL 中存在 postId 且匹配当前卡片时自动展开正面，不匹配时关闭
  useEffect(() => {
    if (openPostId === postId && !mounted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      show(true);
    }
    if (openPostId !== postId && mounted) {
      hide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPostId, postId]);

  return {
    mounted,
    visible,
    showFront,
    open,
    openFront,
    close,
    flipToFront,
    flipToBack,
    comments,
    commentsLoading,
    commentCount,
    reloadComments: loadComments,
  };
}
