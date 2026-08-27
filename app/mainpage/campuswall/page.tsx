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
      <div className="mx-auto max-w-7xl space-y-4">
        {/* 顶部工具栏 */}
        <div className="flex items-center gap-2 sm:gap-3 sticky top-0 z-[10] backdrop-blur-md rounded-xl shadow">
          {/* 搜索框 */}
          <Search placeholder="搜索帖子内容..." />

          {/* 发帖按钮 */}
          <Link
            href="/mainpage/campuswall/create"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-purple)] px-3 text-sm font-medium text-white transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] active:scale-95 sm:px-4"
          >
            发帖
          </Link>
        </div>

        {/* 帖子列表 */}
        <Table query={query} openPostId={openPostId} />
      </div>
    </div>
  )
}