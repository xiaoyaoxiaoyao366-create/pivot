'use client';

import { handleToggleFavorite } from '@/app/lib/actions';
import { useState } from 'react';

const defaultClassName =
  'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)] cursor-pointer';

interface BookmarkButtonProps {
  postId: number;
  /** 服务端查询的初始收藏状态（当前用户是否已收藏），0/1 */
  isFavorited: number;
  className?: string;
}

// 收藏按钮：初始实心态来自数据库，点击切换并调用服务端幂等收藏
export default function BookmarkButton({ postId, isFavorited, className = defaultClassName }: BookmarkButtonProps) {
  const [saved, setSaved] = useState(Boolean(isFavorited));

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextSaved = !saved;
    setSaved(nextSaved);
    handleToggleFavorite(postId);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`${className} ${saved ? 'text-[var(--color-brand-purple)]' : ''}`}
      aria-label={saved ? '取消收藏' : '收藏'}
      aria-pressed={saved}
    >
      <svg className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
      </svg>
    </button>
  );
}
