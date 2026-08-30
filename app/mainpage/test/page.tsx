"use client";

import LLMSection from './LLMSection';
import { SurfaceCard } from '@/app/ui/components/page-frame';
import { handleLearnMessages } from '@/app/lib/actions';
import { useFormStatus } from "react-dom";
function LearnMessagesSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="cursor-pointer rounded-full bg-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "执行中..." : "研究消息格式"}
    </button>
  );
}
export default function TestPage() {
  return (
    <main className="mx-auto w-full max-w-2xl min-w-0 pt-2 md:pt-4">
      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">开发者</h2>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          调试用。会读取本地示例数据并在服务端打印，正式功能请勿依赖此按钮。
        </p>
        <form action={handleLearnMessages} className="mt-4">
          <LearnMessagesSubmit />
        </form>
      </SurfaceCard>
      <div className="mx-auto w-full max-w-2xl min-w-0 pt-2 md:pt-4">
        <LLMSection />
      </div>

    </main>
  );
}

