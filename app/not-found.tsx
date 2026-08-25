'use client'
import Link from "next/link";
import { HomeIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";
import PivotLogo from "@/app/ui/pivot-logo";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--color-paper)] px-6">
      {/* 背景装饰网格 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(var(--color-brand-purple) 1px, transparent 1px), linear-gradient(90deg, var(--color-brand-purple) 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
        }}
      />

      {/* 浮动光晕 */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[var(--color-brand-purple)] opacity-[0.06] blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-80 w-80 rounded-full bg-[var(--color-brand-blue)] opacity-[0.04] blur-[100px]" />

      {/* Logo — 左上角 */}
      <div className="absolute left-6 top-6 z-20">
        <PivotLogo size="sm" />
      </div>

      {/* 内容区 */}
      <div className="relative z-10 flex flex-col items-center text-center">
        {/* 404 数字 */}
        <div className="relative">
          <h1
            className="select-none text-[8rem] font-bold leading-none tracking-tighter text-[var(--color-brand-purple)]/10 sm:text-[12rem] md:text-[16rem]"
            aria-hidden="true"
          >
            404
          </h1>
          <span className="absolute inset-0 flex items-center justify-center text-[4rem] font-bold tracking-tight text-[var(--color-charcoal)] sm:text-[6rem] md:text-[7rem]">
            404
          </span>
        </div>

        {/* 分隔线 */}
        <div className="mt-8 h-px w-16 bg-[var(--color-brand-purple)]/30" />

        {/* 标题 */}
        <h2 className="mt-8 text-2xl font-semibold tracking-tight text-[var(--color-charcoal)] sm:text-3xl">
          页面未找到
        </h2>

        {/* 描述 */}
        <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
          你访问的页面似乎不存在，或者已被移动到其他位置。
        </p>

        {/* 操作按钮 */}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            href="/mainpage"
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-purple)] px-7 py-3 text-sm font-medium text-white shadow-lg shadow-[var(--color-brand-purple)]/20 transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-xl hover:shadow-[var(--color-brand-purple)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)] active:scale-[0.98]"
          >
            <HomeIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-px" />
            返回首页
          </Link>

          <button
            onClick={() => window.history.back()}
            className="group inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-charcoal)]/10 bg-white/60 px-7 py-3 text-sm font-medium text-[var(--color-charcoal)] backdrop-blur-sm transition-all duration-200 hover:border-[var(--color-brand-purple)]/30 hover:bg-white hover:text-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)] active:scale-[0.98]"
          >
            <ArrowLeftIcon className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            返回上一页
          </button>
        </div>

        {/* 底部提示 */}
        <p className="mt-12 text-xs text-[var(--color-muted)]/60">
          如果问题持续存在，请联系管理员
        </p>
      </div>
    </div>
  );
}