import type { Metadata } from 'next';
import { Suspense } from 'react';
import ResourceToolbar from '@/app/ui/resources/resource-toolbar';
import ResourceTable from '@/app/ui/resources/resource-table';
import { ResourceFiltersProvider } from '@/app/ui/resources/resource-filters-context';
import { countTodaySecondHandPosts } from '@/app/lib/dal';
import { resourcesSearchParamsSchema } from '@/app/lib/validations';
import type { ResourceFiltersValue } from '@/app/ui/resources/resource-filters-context';

export const metadata: Metadata = {
  title: '源枢二手资源系统',
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    query?: string;
    sellingType?: string;
    postType?: string;
    negotiable?: string;
    minPrice?: string;
    maxPrice?: string;
    secondHandPostId?: string;
  }>;
}) {
  const params = await searchParams;
  const parsed = resourcesSearchParamsSchema.safeParse(params ?? {});
  const filters: ResourceFiltersValue = {
    query: parsed.success ? parsed.data.query : '',
    sellingType: parsed.success ? parsed.data.sellingType : null,
    postType: parsed.success ? parsed.data.postType : null,
    priceNegotiable: parsed.success ? parsed.data.priceNegotiable : false,
    minPriceCent: parsed.success ? parsed.data.minPriceCent : null,
    maxPriceCent: parsed.success ? parsed.data.maxPriceCent : null,
  };
  const openSecondHandPostId = parsed.success
    ? (parsed.data.secondHandPostId ?? null)
    : null;

  const todayCount = await countTodaySecondHandPosts();

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--color-charcoal)] sm:text-4xl">
          源枢二手资源系统
        </h1>
        <p className="text-2xl font-semibold tracking-tight text-[var(--color-brand-purple)] sm:text-3xl">
          今日更新 {todayCount} 件物品
        </p>
        <p className="text-sm text-[var(--color-muted)]">分类、搜索——又快又准</p>
      </header>

      <ResourceFiltersProvider value={filters}>
        <Suspense fallback={null}>
          <ResourceToolbar />
        </Suspense>

        <Suspense
          fallback={
            <p className="py-16 text-center text-sm text-[var(--color-muted)]">加载中…</p>
          }
        >
          <ResourceTable filters={filters} openSecondHandPostId={openSecondHandPostId} />
        </Suspense>
      </ResourceFiltersProvider>
    </div>
  );
}
