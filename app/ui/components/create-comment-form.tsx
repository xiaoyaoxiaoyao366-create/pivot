import { createPostComment } from '@/app/lib/actions'
import { useActionState } from 'react';
import { ExclamationCircleIcon } from '@heroicons/react/24/outline';

export default function CreatePostCommentForm({ postId }: { postId: number; }) {

  const [errorMessage, formAction, isPending] = useActionState(
    createPostComment,
    undefined,
  );

  return (
    <form action={formAction} >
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
      <input
        type="text"
        name="content"
        placeholder="输入你的见解..."
        className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-400"
      />
      <input
        type="hidden"
        name="postId"
        value={postId}
      />
      <button className="bg-brand-purple rounded-full text-white p-2"
        type="submit">
        {isPending ? "发布中" : "发布"}
      </button>
    </form >
  )
}