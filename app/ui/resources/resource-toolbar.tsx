'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import Search from '@/app/ui/components/search';
import FilterChips from '@/app/ui/components/filter-chips';
import {
  SECOND_HAND_POST_TYPES,
  SECOND_HAND_SELLING_TYPES,
} from '@/app/lib/validations';

const SELLING_OPTIONS = ['全部', ...SECOND_HAND_SELLING_TYPES] as const;
const TYPE_OPTIONS = ['全部', ...SECOND_HAND_POST_TYPES] as const;

export default function ResourceToolbar({
  sellingType,
  postType,
}: {
  sellingType: string | null;
  postType: string | null;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [notice, setNotice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(true);

  const sellingValue = sellingType ?? '全部';
  const typeValue = postType ?? '全部';

  const setFilterParam = (key: 'sellingType' | 'postType', value: string) => {
    const params = new URLSearchParams(searchParams);
    if (!value || value === '全部') {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    replace(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="sticky top-0 z-10 rounded-2xl border border-slate-200/80 bg-white/80 p-2 shadow-[0_4px_12px_-6px_rgba(15,23,42,0.15)] backdrop-blur-md sm:p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="resource-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-[var(--color-charcoal)] transition-colors hover:border-[var(--color-brand-purple)]/40 hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-deep-purple)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)]"
        >
          {filtersOpen ? (
            <ChevronUpIcon className="h-4 w-4" aria-hidden />
          ) : (
            <ChevronDownIcon className="h-4 w-4" aria-hidden />
          )}
          {filtersOpen ? '收起' : '展开'}
        </button>
        <Search placeholder="搜索物品名称或描述..." />
        <button
          type="button"
          onClick={() => setNotice('发布闲置即将开放，敬请期待。')}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white shadow-[0_4px_12px_-4px_rgba(147,109,255,0.5)] transition-all duration-200 hover:scale-105 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-[0_8px_16px_-6px_rgba(147,109,255,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-purple)] active:scale-95"
        >
          <PlusIcon className="h-4 w-4" />
          发布闲置
        </button>
      </div>

      {notice ? (
        <p
          className="mt-3 rounded-xl bg-[var(--color-lavender-light)] px-3 py-2 text-sm text-[var(--color-brand-deep-purple)]"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <div
        id="resource-filters"
        className={`grid transition-[grid-template-rows,margin] duration-300 ease-out ${
          filtersOpen ? 'mt-3 grid-rows-[1fr]' : 'mt-0 grid-rows-[0fr]'
        }`}
      >
        <div className="overflow-hidden">
          <div
            className={`space-y-2 px-1 pb-1 transition-opacity duration-300 ease-out ${
              filtersOpen ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <span className="shrink-0 text-xs font-medium text-[var(--color-muted)]">
                出售/求购
              </span>
              <FilterChips
                options={SELLING_OPTIONS}
                value={sellingValue}
                onChange={(value) => setFilterParam('sellingType', value)}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
              <span className="shrink-0 pt-1.5 text-xs font-medium text-[var(--color-muted)]">
                类型
              </span>
              <FilterChips
                options={TYPE_OPTIONS}
                value={typeValue}
                onChange={(value) => setFilterParam('postType', value)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
