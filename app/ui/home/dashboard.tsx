import Link from "next/link";
import localFont from "next/font/local";
import {
  NewspaperIcon,
  CalendarDaysIcon,
  ShoppingBagIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { PageShell, SurfaceCard } from "@/app/ui/components/page-frame";
import { MOCK_ACTIVITIES, MOCK_FEED } from "@/app/ui/mock/campus";

const displayFont = localFont({
  src: "../../庞门正道粗书体6.0.ttf",
});

function greetingByHour(hour: number) {
  if (hour < 5) return "夜深了";
  if (hour < 12) return "早上好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

const shortcuts = [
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
  {
    name: "二手资源",
    href: "/mainpage/resources",
    hint: "闲置转让",
    icon: ShoppingBagIcon,
  },
];

export default function HomeDashboard({ username }: { username: string }) {
  const now = new Date();
  const greeting = greetingByHour(now.getHours());
  const dateLabel = now.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const upcoming = MOCK_ACTIVITIES.slice(0, 3);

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
        <p className="max-w-xs text-left text-xs leading-relaxed text-[var(--color-muted)] sm:text-right">
          样板页 · 展示布局与交互，数据为演示
        </p>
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
        <section aria-labelledby="home-agenda">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="home-agenda"
              className="text-sm font-semibold text-[var(--color-charcoal)]"
            >
              接下来的活动
            </h2>
            <Link
              href="/mainpage/activities"
              className="text-xs font-medium text-[var(--color-brand-purple)] hover:text-[var(--color-brand-deep-purple)]"
            >
              查看全部
            </Link>
          </div>
          <ol className="space-y-3">
            {upcoming.map((item) => (
              <li key={item.id}>
                <SurfaceCard>
                  <div className="flex gap-4">
                    <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--color-lavender-light)]">
                      <span className="text-[11px] text-[var(--color-brand-deep-purple)]">
                        {item.month}
                      </span>
                      <span className="text-xl font-semibold leading-none text-[var(--color-brand-deep-purple)]">
                        {item.day}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--color-charcoal)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--color-muted)]">
                        {item.weekday} {item.time} · {item.place}
                      </p>
                    </div>
                  </div>
                </SurfaceCard>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="home-feed">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="home-feed"
              className="text-sm font-semibold text-[var(--color-charcoal)]"
            >
              校园墙片段
            </h2>
            <Link
              href="/mainpage/campuswall"
              className="text-xs font-medium text-[var(--color-brand-purple)] hover:text-[var(--color-brand-deep-purple)]"
            >
              去校园墙
            </Link>
          </div>
          <SurfaceCard hover={false} className="divide-y divide-slate-100 p-0">
            {MOCK_FEED.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--color-lavender-light)]/60"
              >
                <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                  {item.tag}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-charcoal)]">
                  {item.title}
                </span>
              </Link>
            ))}
          </SurfaceCard>
        </section>
      </div>
    </PageShell>
  );
}
