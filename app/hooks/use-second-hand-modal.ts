'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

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
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (unmountTimer.current) clearTimeout(unmountTimer.current);
    };
  }, []);

  const buildQueryString = useCallback(
    (nextPostId: number | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextPostId === null) {
        params.delete(QUERY_KEY);
      } else {
        params.set(QUERY_KEY, String(nextPostId));
      }
      const qs = params.toString();
      return qs ? `?${qs}` : '';
    },
    [searchParams],
  );

  const show = useCallback(() => {
    if (unmountTimer.current) clearTimeout(unmountTimer.current);
    setMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
  }, []);

  const hide = useCallback(() => {
    setVisible(false);
    unmountTimer.current = setTimeout(() => setMounted(false), 300);
  }, []);

  const open = useCallback(() => {
    show();
    router.push(`/mainpage/resources${buildQueryString(postId)}`, { scroll: false });
  }, [show, router, buildQueryString, postId]);

  const close = useCallback(() => {
    hide();
    router.push(`/mainpage/resources${buildQueryString(null)}`, { scroll: false });
  }, [hide, router, buildQueryString]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [mounted, close]);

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
