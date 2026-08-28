"use client";

import { createPostComment } from '@/app/lib/actions'
import { useActionState, useEffect, useRef, useState } from 'react';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { getCurrentUserJWTP } from '@/auth'
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

export default function CreatePostCommentForm({
  postId,
  onCommentPosted,
}: {
  postId: number;
  onCommentPosted?: () => void;
}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const callbackUrl = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

  useEffect(() => {
    getCurrentUserJWTP().then((user) => setIsLoggedIn(!!user));
  }, []);

  const [state, formAction, isPending] = useActionState(
    createPostComment,
    undefined,
  );
  const onCommentPostedRef = useRef(onCommentPosted);
  onCommentPostedRef.current = onCommentPosted;

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      onCommentPostedRef.current?.();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="w-full">

      {/* 状态提示 */}
      <div
        className="flex min-h-[20px] items-center gap-1.5 my-1"
        aria-live="polite"
        aria-atomic="true"
      >
        {state && !state.success && (
          <>
            <ExclamationCircleIcon className="h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm text-red-500">{state.message}</p>
          </>
        )}
        {state?.success && (
          <p className="text-sm text-emerald-600">{state.message}</p>
        )}
        {!isLoggedIn && (
          <p className="text-sm text-slate-500">
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
              className="font-medium text-[var(--color-brand-purple)] hover:underline"
            >
              登录
            </Link>
            后即可发表评论
          </p>
        )}
      </div>
      {/* 评论输入框 */}
      <div className="flex items-center gap-2 border-t border-slate-100 pt-2">
        <input
          type="text"
          name="content"
          placeholder={isLoggedIn ? "输入你的见解..." : "请先登录"}
          maxLength={500}
          autoComplete="off"
          disabled={!isLoggedIn}
          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-600 outline-none transition-all placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-purple)]/20 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <input
          type="hidden"
          name="postId"
          value={postId}
        />
        <button
          className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-md hover:shadow-[var(--color-brand-purple)]/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer sm:h-10 sm:px-5"
          type="submit"
          disabled={isPending || !isLoggedIn}
          aria-disabled={isPending || !isLoggedIn}
        >
          {isPending ? "发布中..." : "发布"}
        </button>
      </div>
    </form>
  )
}
