import { createPostComment } from '@/app/lib/actions'
import { useActionState } from 'react';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';

export default function CreatePostCommentForm({ postId }: { postId: number; }) {

  const [errorMessage, formAction, isPending] = useActionState(
    createPostComment,
    undefined,
  );

  return (
    <form action={formAction} className="w-full space-y-2">
      {/* 错误提示 */}
      <div
        className="flex min-h-[20px] items-center gap-1.5"
        aria-live="polite"
        aria-atomic="true"
      >
        {errorMessage && (
          <>
            <ExclamationCircleIcon className="h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm text-red-500">{errorMessage}</p>
          </>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          name="content"
          placeholder="输入你的见解..."
          maxLength={500}
          autoComplete="off"
          className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-600 outline-none transition-all placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-purple)]/20"
        />
        <input
          type="hidden"
          name="postId"
          value={postId}
        />
        <button
          className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-purple)] px-5 text-sm font-medium text-white transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-md hover:shadow-[var(--color-brand-purple)]/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          type="submit"
          disabled={isPending}
          aria-disabled={isPending}
        >
          {isPending ? "发布中..." : "发布"}
        </button>
      </div>
    </form>
  )
}
