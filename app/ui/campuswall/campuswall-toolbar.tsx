import Link from 'next/link';
import { PlusIcon } from '@heroicons/react/24/outline';
import Search from '@/app/ui/components/search';

export default function CampusWallToolbar() {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-2 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.15)] backdrop-blur-md">
      <Search placeholder="搜索帖子内容..." />

      <Link
        href="/mainpage/campuswall/create"
        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white shadow-[0_4px_12px_-4px_rgba(147,109,255,0.5)] transition-all duration-200 hover:scale-105 hover:bg-[var(--color-brand-purple)] hover:shadow-[0_8px_16px_-6px_rgba(147,109,255,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] active:scale-95 active:translate-y-0"
      >
        <PlusIcon className="h-4 w-4" />
        发帖
      </Link>
    </div>
  );
}
