import Link from "next/link";
import localFont from "next/font/local";
import {
  NewspaperIcon,
  CalendarDaysIcon,
  ShoppingBagIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { PageShell, SurfaceCard } from "@/app/ui/components/page-frame";
import { formatPriceCent } from "@/app/lib/utils";

const displayFont = localFont({
  src: "../../庞门正道粗书体6.0.ttf",
});

function greetingByHour(hour: number) {
  if (hour < 5) return "夜深了";
  if (hour < 12) return "早上好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

function hotPostsHeading(dayOffset: number) {
  if (dayOffset <= 0) return "今日校园墙热帖";
  if (dayOffset === 1) return "昨日校园墙热帖";
  return `${dayOffset} 天前校园墙热帖`;
}

const shortcuts = [
  {
    name: "二手资源",
    href: "/mainpage/resources",
    hint: "闲置转让",
    icon: ShoppingBagIcon,
  },
  {
    name: "校园墙",
    href: "/mainpage/campuswall",
    hint: "看帖、发帖",
    icon: NewspaperIcon,
  },
  {
    name: "活动信息",
    href: "/mainpage/activities",
    hint: "讲座与社团",
    icon: CalendarDaysIcon,
  },
];

export type HomeSecondHandItem = {
  postId: number;
  postItemName: string;
  priceCent: number | null;
  sellingType: string;
  postType: string;
};

export type HomeHotPostItem = {
  postId: number;
  title: string;
  postType: string | null;
  praiseCount: number;
};

export default function HomeDashboard({
  username,
  todaySecondHand,
  hotPosts,
  hotPostsDayOffset,
}: {
  username: string;
  todaySecondHand: HomeSecondHandItem[];
  hotPosts: HomeHotPostItem[];
  hotPostsDayOffset: number;
}) {
  const now = new Date();
  const greeting = greetingByHour(now.getHours());
  const dateLabel = now.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  return (
    <PageShell>
      <header className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-[var(--color-muted)]">{dateLabel}</p>
          <h1
            className={`${displayFont.className} mt-1 break-words text-2xl text-[var(--color-brand-purple)] sm:text-4xl`}
          >
            {greeting}，{username}
          </h1>
        </div>
      </header>

      <section aria-label="快捷入口" className="grid gap-3 sm:grid-cols-3">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="block min-w-0">
              <SurfaceCard>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-lavender-light)] text-[var(--color-brand-purple)]">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[var(--color-charcoal)]">
                      {item.name}
                    </span>
                    <span className="block text-xs text-[var(--color-muted)]">
                      {item.hint}
                    </span>
                  </span>
                  <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--color-brand-purple)]" />
                </div>
              </SurfaceCard>
            </Link>
          );
        })}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section aria-labelledby="home-second-hand">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="home-second-hand"
              className="text-sm font-semibold text-[var(--color-charcoal)]"
            >
              今日上新的二手
            </h2>
            <Link
              href="/mainpage/resources"
              className="text-xs font-medium text-[var(--color-brand-purple)] hover:text-[var(--color-brand-deep-purple)]"
            >
              查看更多
            </Link>
          </div>
          {todaySecondHand.length === 0 ? (
            <SurfaceCard hover={false}>
              <p className="text-sm text-[var(--color-muted)]">
                今天还没有新上架的二手帖，去二手资源逛逛吧。
              </p>
            </SurfaceCard>
          ) : (
            <ul className="space-y-3">
              {todaySecondHand.map((item) => (
                <li key={item.postId}>
                  <Link
                    href={`/mainpage/resources?secondHandPostId=${item.postId}`}
                    className="block min-w-0"
                  >
                    <SurfaceCard>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--color-charcoal)]">
                            {item.postItemName}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                            <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 font-medium text-[var(--color-brand-deep-purple)]">
                              {item.sellingType}
                            </span>
                            {item.postType ? (
                              <span>{item.postType}</span>
                            ) : null}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[var(--color-brand-purple)]">
                          {formatPriceCent(item.priceCent)}
                        </span>
                      </div>
                    </SurfaceCard>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="home-feed">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="home-feed"
              className="text-sm font-semibold text-[var(--color-charcoal)]"
            >
              {hotPostsHeading(hotPostsDayOffset)}
            </h2>
            <Link
              href="/mainpage/campuswall"
              className="text-xs font-medium text-[var(--color-brand-purple)] hover:text-[var(--color-brand-deep-purple)]"
            >
              查看更多
            </Link>
          </div>
          <SurfaceCard hover={false} className="divide-y divide-slate-100 p-0">
            {hotPosts.length === 0 ? (
              <p className="px-5 py-3.5 text-sm text-[var(--color-muted)]">
                近 30 天暂无校园墙帖子。
              </p>
            ) : (
              hotPosts.map((item) => (
                <Link
                  key={item.postId}
                  href={`/mainpage/campuswall?postId=${item.postId}`}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--color-lavender-light)]/60"
                >
                  <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                    {item.postType?.trim() || "校园墙"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-charcoal)]">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[11px] text-[var(--color-muted)]">
                    {item.praiseCount} 赞
                  </span>
                </Link>
              ))
            )}
          </SurfaceCard>
        </section>
      </div>
    </PageShell>
  );
}
