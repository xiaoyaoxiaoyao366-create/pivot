'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import Search from '@/app/ui/components/search';
import FilterChips from '@/app/ui/components/filter-chips';
import {
  MAX_PRICE_YUAN,
  SECOND_HAND_POST_TYPES,
  SECOND_HAND_SELLING_TYPES,
} from '@/app/lib/validations';

const SELLING_OPTIONS = ['全部', ...SECOND_HAND_SELLING_TYPES] as const;
const TYPE_OPTIONS = ['全部', ...SECOND_HAND_POST_TYPES] as const;

function formatYuanForInput(cent: number | null): string {
  if (cent == null) return '';
  const yuan = cent / 100;
  if (Number.isInteger(yuan)) return String(yuan);
  return yuan.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function parseYuanInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE_YUAN) return null;
  return n;
}

export default function ResourceToolbar({
  sellingType,
  postType,
  priceNegotiable,
  minPriceCent,
  maxPriceCent,
}: {
  sellingType: string | null;
  postType: string | null;
  priceNegotiable: boolean;
  minPriceCent: number | null;
  maxPriceCent: number | null;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();
  const [notice, setNotice] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(true);

  const sellingValue = sellingType ?? '全部';
  const typeValue = postType ?? '全部';
  const urlMin = formatYuanForInput(minPriceCent);
  const urlMax = formatYuanForInput(maxPriceCent);
  const [minDraft, setMinDraft] = useState(urlMin);
  const [maxDraft, setMaxDraft] = useState(urlMax);

  useEffect(() => {
    setMinDraft(urlMin);
    setMaxDraft(urlMax);
  }, [urlMin, urlMax]);

  const replaceParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams);
    mutate(params);
    const qs = params.toString();
    replace(qs ? `${pathname}?${qs}` : pathname);
  };

  const setFilterParam = (key: 'sellingType' | 'postType', value: string) => {
    replaceParams((params) => {
      if (!value || value === '全部') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
  };

  const setNegotiable = (enabled: boolean) => {
    replaceParams((params) => {
      if (enabled) {
        params.set('negotiable', '1');
        params.delete('minPrice');
        params.delete('maxPrice');
      } else {
        params.delete('negotiable');
      }
    });
  };

  const applyPriceRange = useDebouncedCallback((minRaw: string, maxRaw: string) => {
    let min = parseYuanInput(minRaw);
    let max = parseYuanInput(maxRaw);
    if (min != null && max != null && min > max) {
      [min, max] = [max, min];
    }

    replaceParams((params) => {
      params.delete('negotiable');
      if (min == null) params.delete('minPrice');
      else params.set('minPrice', String(min));
      if (max == null) params.delete('maxPrice');
      else params.set('maxPrice', String(max));
    });
  }, 300);

  const onMinChange = (value: string) => {
    setMinDraft(value);
    applyPriceRange(value, maxDraft);
  };

  const onMaxChange = (value: string) => {
    setMaxDraft(value);
    applyPriceRange(minDraft, value);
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
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <span className="shrink-0 text-xs font-medium text-[var(--color-muted)]">
                价格
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={priceNegotiable}
                  onClick={() => setNegotiable(!priceNegotiable)}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 ${
                    priceNegotiable
                      ? 'bg-[var(--color-brand-purple)] text-white shadow-sm'
                      : 'bg-white text-[var(--color-charcoal)]/70 ring-1 ring-slate-200 hover:text-[var(--color-brand-deep-purple)] hover:ring-[var(--color-brand-purple)]/30'
                  }`}
                >
                  面议
                </button>
                <div
                  className={`flex flex-wrap items-center gap-1.5 text-sm ${
                    priceNegotiable ? 'pointer-events-none opacity-40' : ''
                  }`}
                >
                  <label className="sr-only" htmlFor="price-min">
                    最低价（元）
                  </label>
                  <input
                    id="price-min"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_PRICE_YUAN}
                    step="any"
                    placeholder="最低价"
                    value={priceNegotiable ? '' : minDraft}
                    disabled={priceNegotiable}
                    onChange={(e) => onMinChange(e.target.value)}
                    className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 tabular-nums text-[var(--color-charcoal)] outline-none placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:ring-2 focus:ring-[var(--color-brand-purple)]/20 disabled:bg-slate-50"
                  />
                  <span className="text-[var(--color-muted)]">—</span>
                  <label className="sr-only" htmlFor="price-max">
                    最高价（元）
                  </label>
                  <input
                    id="price-max"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={MAX_PRICE_YUAN}
                    step="any"
                    placeholder="最高价"
                    value={priceNegotiable ? '' : maxDraft}
                    disabled={priceNegotiable}
                    onChange={(e) => onMaxChange(e.target.value)}
                    className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 tabular-nums text-[var(--color-charcoal)] outline-none placeholder:text-slate-400 focus:border-[var(--color-brand-purple)] focus:ring-2 focus:ring-[var(--color-brand-purple)]/20 disabled:bg-slate-50"
                  />
                  <span className="text-xs text-[var(--color-muted)]">元</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
