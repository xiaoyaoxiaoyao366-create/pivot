'use client';

import { handlePressPraise } from '@/app/lib/actions';
import { displayCount } from '@/app/lib/utils';
import { useRef, useState } from 'react';

interface PraiseButtonProps {
  postId: number;
  praiseCount: number;
  /** 服务端查询的初始点赞状态（当前用户是否已点赞），0/1 */
  isPraised: number;
}

// 点赞按钮：初始实心态来自数据库，乐观更新计数 + 光标位置涟漪动画
export default function PraiseButton({ postId, praiseCount, isPraised }: PraiseButtonProps) {
  const [isPraisedState, setIsPraisedState] = useState(Boolean(isPraised));
  const [localPraiseCount, setLocalPraiseCount] = useState(praiseCount);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTogglePraise = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    // 计算光标相对于按钮的位置，作为涟漪扩散的起点
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      if (rippleTimer.current) clearTimeout(rippleTimer.current);
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top, id: Date.now() });
      rippleTimer.current = setTimeout(() => setRipple(null), 600);
    }
    // 先基于当前状态计算目标态，避免依赖批处理时序
    const nextIsPraised = !isPraisedState;
    setIsPraisedState(nextIsPraised);
    setLocalPraiseCount((prev) => Math.max(0, prev + (nextIsPraised ? 1 : -1)));
    // 服务端以 user_praises 表为准做幂等切换
    handlePressPraise(postId);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`relative inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)] cursor-pointer ${isPraisedState ? 'text-[var(--color-brand-purple)]' : ''}`}
      onClick={handleTogglePraise}
    >
      {ripple && (
        <span
          key={ripple.id}
          className={`pointer-events-none absolute rounded-full bg-[var(--color-brand-purple)] ${isPraisedState ? 'animate-ripple-fast' : 'animate-ripple-fast-back'}`}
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
      <svg className="h-4 w-4" fill={isPraisedState ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
      <span>{displayCount(localPraiseCount)}</span>
    </button>
  );
}
