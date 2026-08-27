import Search from '@/app/ui/components/search'
import Table from '@/app/ui/campuswall/table'
import Link from 'next/link'
import { campusWallSearchParamsSchema } from '@/app/lib/validations'

export default async function CampusWall(
  { searchParams }: {
    searchParams?: Promise<{ query?: string; postId?: string }>;
  }
) {
  const params = await searchParams;
  const parsed = campusWallSearchParamsSchema.safeParse(params ?? {});
  const query = parsed.success ? parsed.data.query : '';
  const openPostId = parsed.success ? parsed.data.postId : null;

  return (
    <div>
      {/* 顶部工具栏 */}
      <div className="sticky top-[-20px] z-[10] -mx-3 border-b border-slate-200/60 bg-white/80 px-3 py-3 backdrop-blur-md md:-mx-5 md:px-5">
        <div className="mx-auto flex max-w-7xl items-center gap-2 sm:gap-3">
          <Search placeholder="搜索帖子内容..." />
          <Link
            href="/mainpage/campuswall/create"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-purple)] px-3 text-sm font-medium text-white shadow-[0_2px_8px_-2px_rgba(147,109,255,0.45)] transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-[0_4px_12px_-2px_rgba(76,29,149,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] active:scale-95 sm:px-4"
          >
            发帖
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-4 mt-6">
        {/* 帖子列表 */}
        <Table query={query} openPostId={openPostId} />
      </div>
    </div>
  )
}