'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const UNMOUNT_MS = 300;

/** 挂载/可见性 + 延迟卸载，供校园墙/二手弹窗共用（URL 语义仍由各自 hook 管） */
export function useModalPresence() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (unmountTimer.current) clearTimeout(unmountTimer.current);
    };
  }, []);

  const show = useCallback(() => {
    if (unmountTimer.current) clearTimeout(unmountTimer.current);
    setMounted(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setVisible(true));
    });
  }, []);

  const hide = useCallback(() => {
    setVisible(false);
    unmountTimer.current = setTimeout(() => setMounted(false), UNMOUNT_MS);
  }, []);

  return { mounted, visible, show, hide };
}

let htmlLockCount = 0;

function lockHtmlScroll() {
  htmlLockCount += 1;
  document.documentElement.style.overflow = 'hidden';
}
function unlockHtmlScroll() {
  htmlLockCount = Math.max(0, htmlLockCount - 1);
  if (htmlLockCount === 0) document.documentElement.style.overflow = '';
}

// 下面函数的功能是：当mounted为true时，按下Escape键时，调用onEscape函数
export function useLockScrollOnEscape(
  mounted: boolean,
  onEscape: () => void,
  options?: { capture?: boolean },
) {
  const capture = options?.capture ?? false;

  useEffect(() => {
    // 如果没有挂载组件，就直接什么都不做
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape();
      if (capture) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      onEscape();
    };
    // 按下Escape键时，调用onEscape函数
    document.addEventListener('keydown', onKey, capture);
    lockHtmlScroll();
    // 组件卸载的时候会去除监听器并且去除页面滚动的锁定
    return () => {
      document.removeEventListener('keydown', onKey, capture);
      unlockHtmlScroll();
    };
  }, [mounted, onEscape, capture]);
}

export function buildModalQueryString(
  searchParams: { toString(): string },
  key: string,
  nextPostId: number | null,
) {
  const params = new URLSearchParams(searchParams.toString());
  if (nextPostId === null) {
    params.delete(key);
  } else {
    params.set(key, String(nextPostId));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
