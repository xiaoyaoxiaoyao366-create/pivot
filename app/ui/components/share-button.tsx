'use client';

import { sharePost } from '@/app/lib/actions';
import type { ActionResult } from '@/app/lib/types';
import { displayCount } from '@/app/lib/utils';
import { CopyToast, useCopyToast } from '@/app/ui/components/copy-toast';
import { useState } from 'react';

interface ShareButtonProps {
  postId: number;
  shareCount: number;
  /** 展示文案前缀，弹窗内用「分享」 */
  label?: string;
  /** 只显示图标，尺寸由 className 控制（二手弹窗顶栏） */
  iconOnly?: boolean;
  className?: string;
  /** 自定义分享链接；默认校园墙 deep-link */
  buildShareUrl?: (postId: number) => string;
  /** 服务端累计分享；默认 sharePost（校园墙） */
  onShareCounted?: (postId: number) => Promise<ActionResult>;
}

function defaultCampusWallShareUrl(postId: number) {
  return `${window.location.origin}/mainpage/campuswall?postId=${postId}`;
}

// 分享按钮：生成帖子展开页 URL → 复制到剪贴板 → 居中提示 → 服务端累计分享数
export default function ShareButton({
  postId,
  shareCount,
  label,
  iconOnly = false,
  className = 'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)] cursor-pointer',
  buildShareUrl = defaultCampusWallShareUrl,
  onShareCounted = sharePost,
}: ShareButtonProps) {
  const [localShareCount, setLocalShareCount] = useState(shareCount);
  const { toastMessage, flashToast, mounted } = useCopyToast();

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = buildShareUrl(postId);
    try {
      await navigator.clipboard.writeText(url);
      flashToast('链接已复制到剪切板');
      setLocalShareCount((prev) => prev + 1);
      void onShareCounted(postId);
    } catch {
      flashToast('复制失败，请手动复制');
    }
  };

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={handleShare}
        aria-label={iconOnly ? '分享' : undefined}
      >
        <svg
          className={iconOnly ? 'h-5 w-5' : 'h-4 w-4'}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
        </svg>
        {iconOnly ? null : (
          <span>
            {label ? `${label} ` : ''}
            {displayCount(localShareCount)}
          </span>
        )}
      </button>

      <CopyToast message={toastMessage} mounted={mounted} />
    </>
  );
}
