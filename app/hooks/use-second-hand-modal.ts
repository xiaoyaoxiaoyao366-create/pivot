'use client';

import { useCallback, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  buildModalQueryString,
  useLockScrollOnEscape,
  useModalPresence,
} from '@/app/hooks/use-modal-presence';

const QUERY_KEY = 'secondHandPostId';

interface UseSecondHandModalOptions {
  postId: number;
  /** URL ?secondHandPostId= 解析值，用于分享直达与前进/后退同步 */
  openSecondHandPostId?: number | null;
}

/** 二手帖详情弹窗：挂载/可见性、URL 同步、ESC 关闭、滚动锁定（无评论翻面） */
export function useSecondHandModal({
  postId,
  openSecondHandPostId,
}: UseSecondHandModalOptions) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mounted, visible, show, hide } = useModalPresence();

  const buildQueryString = useCallback(
    (nextPostId: number | null) =>
      buildModalQueryString(searchParams, QUERY_KEY, nextPostId),
    [searchParams],
  );

  const open = useCallback(() => {
    show();
    router.push(`/mainpage/resources${buildQueryString(postId)}`, { scroll: false });
  }, [show, router, buildQueryString, postId]);

  const close = useCallback(() => {
    hide();
    router.push(`/mainpage/resources${buildQueryString(null)}`, { scroll: false });
  }, [hide, router, buildQueryString]);

  useLockScrollOnEscape(mounted, close);

  useEffect(() => {
    if (openSecondHandPostId === postId && !mounted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      show();
    }
    if (openSecondHandPostId !== postId && mounted) {
      hide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSecondHandPostId, postId]);

  return { mounted, visible, open, close };
}
