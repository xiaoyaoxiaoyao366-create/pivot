"use client";

import { useMemo, useState } from "react";
import Search from "@/app/ui/components/search";
import FilterChips from "@/app/ui/components/filter-chips";
import { PageHeader, PageShell, SurfaceCard } from "@/app/ui/components/page-frame";
import { MOCK_ACTIVITIES, type ActivityCategory } from "@/app/ui/mock/campus";

const CATEGORIES = ["全部", "讲座", "社团", "竞赛", "招聘"] as const;

function statusClass(status: string) {
  if (status === "已满员") return "bg-slate-100 text-slate-500";
  if (status === "即将开始") return "bg-amber-50 text-amber-700";
  return "bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)]";
}

export default function ActivityBoard({ query }: { query: string }) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("全部");
  const [joined, setJoined] = useState<number[]>([]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_ACTIVITIES.filter((item) => {
      const matchCategory =
        category === "全部" || item.category === (category as ActivityCategory);
      const matchQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.place.toLowerCase().includes(q) ||
        item.organizer.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [category, query]);

  const featured = list[0];
  const rest = list.slice(1);

  return (
    <PageShell>
      <PageHeader
        title="活动信息"
        description="讲座、社团、竞赛与招聘入口。当前为演示数据。"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Search placeholder="搜索活动、地点或主办方..." />
        <div className="shrink-0">
          <FilterChips
            options={CATEGORIES}
            value={category}
            onChange={(value) => setCategory(value as (typeof CATEGORIES)[number])}
          />
        </div>
      </div>

      {featured ? (
        <SurfaceCard className="bg-[var(--color-lavender-light)]/40">
          <p className="text-[11px] font-medium tracking-wide text-[var(--color-brand-deep-purple)]">
            置顶
          </p>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-white shadow-sm">
              <span className="text-xs text-[var(--color-brand-deep-purple)]">
                {featured.month}
              </span>
              <span className="text-3xl font-semibold leading-none text-[var(--color-brand-deep-purple)]">
                {featured.day}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[var(--color-charcoal)]">
                  {featured.title}
                </h2>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(featured.status)}`}>
                  {featured.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                {featured.weekday} {featured.time} · {featured.place} · {featured.organizer}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {featured.summary}
              </p>
            </div>
            <JoinButton
              full={featured.status === "已满员"}
              joined={joined.includes(featured.id)}
              onToggle={() =>
                setJoined((prev) =>
                  prev.includes(featured.id)
                    ? prev.filter((id) => id !== featured.id)
                    : [...prev, featured.id],
                )
              }
            />
          </div>
        </SurfaceCard>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-[var(--color-muted)]">
          没有符合条件的活动
        </p>
      )}

      <ul className="space-y-3">
        {rest.map((item) => {
          const isJoined = joined.includes(item.id);
          const full = item.status === "已满员";
          return (
            <li key={item.id}>
              <SurfaceCard>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--color-lavender-light)]">
                    <span className="text-[11px] text-[var(--color-brand-deep-purple)]">
                      {item.month}
                    </span>
                    <span className="text-xl font-semibold leading-none text-[var(--color-brand-deep-purple)]">
                      {item.day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--color-charcoal)]">
                        {item.title}
                      </h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[var(--color-muted)] ring-1 ring-slate-200">
                        {item.category}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted)]">
                      {item.weekday} {item.time} · {item.place}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{item.summary}</p>
                  </div>
                  <JoinButton
                    full={full}
                    joined={isJoined}
                    onToggle={() =>
                      setJoined((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((id) => id !== item.id)
                          : [...prev, item.id],
                      )
                    }
                  />
                </div>
              </SurfaceCard>
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
}

function JoinButton({
  full,
  joined,
  onToggle,
}: {
  full: boolean;
  joined: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      disabled={full}
      onClick={onToggle}
      className={`h-10 w-full shrink-0 cursor-pointer rounded-xl px-4 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
        joined
          ? "bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)]"
          : "bg-[var(--color-brand-purple)] text-white hover:bg-[var(--color-brand-deep-purple)]"
      }`}
    >
      {full ? "已满员" : joined ? "已报名" : "报名"}
    </button>
  );
}
