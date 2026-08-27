"use client";

import { useMemo, useState } from "react";
import Search from "@/app/ui/components/search";
import FilterChips from "@/app/ui/components/filter-chips";
import { PageHeader, PageShell, SurfaceCard } from "@/app/ui/components/page-frame";
import { MOCK_RESOURCES, type ResourceCategory } from "@/app/ui/mock/campus";

const CATEGORIES = ["全部", "教材", "数码", "生活", "出行"] as const;

export default function ResourceBoard({ query }: { query: string }) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("全部");
  const [wanted, setWanted] = useState<number[]>([]);
  const [notice, setNotice] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_RESOURCES.filter((item) => {
      const matchCategory =
        category === "全部" || item.category === (category as ResourceCategory);
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.place.toLowerCase().includes(q) ||
        item.seller.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [category, query]);

  return (
    <PageShell>
      <PageHeader
        title="二手资源"
        description="同学之间的闲置转让。当前为演示数据，下单未接入。"
        action={
          <button
            type="button"
            onClick={() => setNotice("发布闲置尚未接入，这是前端样板。")}
            className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-all duration-200 hover:bg-[var(--color-brand-deep-purple)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-95 sm:w-auto"
          >
            发布闲置
          </button>
        }
      />

      {notice ? (
        <p
          className="rounded-xl bg-[var(--color-lavender-light)] px-3 py-2 text-sm text-[var(--color-brand-deep-purple)]"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Search placeholder="搜索闲置、地点或卖家..." />
        <div className="shrink-0">
          <FilterChips
            options={CATEGORIES}
            value={category}
            onChange={(value) => setCategory(value as (typeof CATEGORIES)[number])}
          />
        </div>
      </div>

      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-[var(--color-muted)]">
          没有符合条件的闲置
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((item) => {
            const isWanted = wanted.includes(item.id);
            return (
              <li key={item.id} className="min-w-0">
                <SurfaceCard className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                      {item.category}
                    </span>
                    <span className="text-lg font-semibold tabular-nums text-[var(--color-brand-purple)]">
                      ¥{item.price}
                    </span>
                  </div>
                  <h2 className="mt-3 text-sm font-semibold text-[var(--color-charcoal)]">
                    {item.title}
                  </h2>
                  <p className="mt-1 flex-1 text-sm leading-relaxed text-slate-600">
                    {item.summary}
                  </p>
                  <p className="mt-3 text-xs text-[var(--color-muted)]">
                    {item.condition} · {item.place} · {item.seller}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setWanted((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id],
                      )
                    }
                    className={`mt-4 h-10 cursor-pointer rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 ${
                      isWanted
                        ? "bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)]"
                        : "bg-white text-[var(--color-charcoal)] ring-1 ring-slate-200 hover:ring-[var(--color-brand-purple)]/40"
                    }`}
                  >
                    {isWanted ? "已标记想要" : "想要"}
                  </button>
                </SurfaceCard>
              </li>
            );
          })}
        </ul>
      )}
    </PageShell>
  );
}
