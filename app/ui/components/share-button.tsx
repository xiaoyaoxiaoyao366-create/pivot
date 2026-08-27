'use client';

import { sharePost } from '@/app/lib/actions';
import { displayCount } from '@/app/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const TOAST_DURATION_MS = 2000;

interface ShareButtonProps {
  postId: number;
  shareCount: number;
  /** 展示文案前缀，弹窗内用「分享」 */
  label?: string;
  className?: string;
}

// 分享按钮：生成帖子展开页 URL → 复制到剪贴板 → 居中提示 → 服务端累计分享数
export default function ShareButton({
  postId,
  shareCount,
  label,
  className = 'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer',
}: ShareButtonProps) {
  const [localShareCount, setLocalShareCount] = useState(shareCount);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const flashToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastMessage(message);
    toastTimer.current = setTimeout(() => setToastMessage(null), TOAST_DURATION_MS);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/mainpage/campuswall?postId=${postId}`;
    try {
      await navigator.clipboard.writeText(url);
      flashToast('已复制链接');
      setLocalShareCount((prev) => prev + 1);
      void sharePost(postId);
    } catch {
      flashToast('复制失败，请手动复制');
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={handleShare}>
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
        </svg>
        <span>
          {label ? `${label} ` : ''}
          {displayCount(localShareCount)}
        </span>
      </button>

      {mounted &&
        toastMessage &&
        createPortal(
          <div
            className="pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center"
            aria-live="polite"
            aria-atomic="true"
          >
            <div className="rounded-xl bg-slate-900/90 px-4 py-3 text-sm font-medium text-white shadow-lg">
              {toastMessage}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
