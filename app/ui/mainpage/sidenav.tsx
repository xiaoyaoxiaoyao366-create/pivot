"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { getCurrentUsername } from '@/app/lib/actions'
import PivotLogo from "@/app/ui/pivot-logo";
import { logout } from "@/app/lib/actions";
import {
  HomeIcon,
  NewspaperIcon,
  ShoppingBagIcon,
  Cog6ToothIcon,
  ArrowRightEndOnRectangleIcon,
  CalendarDaysIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";

const navItems = [
  { name: "首页", href: "/mainpage", icon: HomeIcon },
  { name: "校园墙", href: "/mainpage/campuswall", icon: NewspaperIcon },
  { name: "活动信息", href: "/mainpage/activities", icon: CalendarDaysIcon },
  { name: "二手资源", href: "/mainpage/resources", icon: ShoppingBagIcon },
  { name: "设置", href: "/mainpage/settings", icon: Cog6ToothIcon },
];

export default function SideNav() {
  const [username, setUsername] = useState('')
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      setIsLoggingOut(false);
    }
  };
  useEffect(() => {
    getCurrentUsername().then(username => { setUsername(username || '') });
  }, []);

  return (
    <aside className="flex h-full w-64 flex-col bg-[var(--color-paper)] shadow">
      {/* Logo区域 */}
      <div className="px-6 pt-8 pb-6">
        <PivotLogo size="sm" />
      </div>

      {/* 主导航 */}
      <nav className="flex-1 px-4 py-2" aria-label="主导航">
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`
                    group relative flex items-center gap-3 rounded-lg px-3 py-2.5
                    text-sm font-medium transition-colors duration-150 ease-out
                    focus-visible:outline-none focus-visible:ring-2 
                    focus-visible:ring-[var(--color-brand-pink)]/40 
                    focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)]
                    ${isActive
                      ? "bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)] shadow"
                      : "text-[var(--color-charcoal)]/70 hover:shadow hover:text-[var(--color-brand-deep-purple)]"
                    }
                  `}
                  aria-current={isActive ? "page" : undefined}
                >
                  {/* 活跃指示器 */}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[var(--color-brand-pink)]" />
                  )}

                  <Icon
                    className={`
                      h-5 w-5 shrink-0 transition-colors duration-150
                      ${isActive
                        ? "text-[var(--color-brand-pink)]"
                        : "text-[var(--color-muted)] group-hover:text-[var(--color-brand-pink)]/70"
                      }
                    `}
                    aria-hidden="true"
                  />

                  <span className="relative">
                    {item.name}
                    {/* 悬停下划线 */}
                    <span
                      className={`
                        absolute -bottom-px left-0 h-px bg-[var(--color-brand-pink)]
                        transition-all duration-200 ease-out
                        ${isActive ? "w-full" : "w-0 group-hover:w-full"}
                      `}
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 底部区域 */}
      <div className="px-4 py-5 space-y-4">
        {/* 用户信息 */}
        {username && (
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)]">
              <UserCircleIcon className="h-5 w-5 text-[var(--color-brand-deep-purple)]" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--color-charcoal)]">
                {username}
              </p>
              <p className="text-xs text-[var(--color-muted)]">已登录</p>
            </div>
          </div>
        )}
        {/* 登出按钮 */}
        <form action={handleLogout}>
          <button
            type="submit"
            disabled={isLoggingOut}
            className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--color-muted)] transition-all duration-150 ease-out hover:bg-red-50/80 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer hover:shadow"
          >
            <ArrowRightEndOnRectangleIcon
              className="h-5 w-5 shrink-0 text-[var(--color-muted)] transition-all duration-150 group-hover:text-red-500 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
            <span>{isLoggingOut ? "退出中..." : "退出登录"}</span>
          </button>
        </form>

        {/* 分隔线 */}
        <div className="border-t border-gray-200" />

        {/* 系统状态 */}
        <div className="flex items-center gap-2.5 px-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-xs font-medium text-[var(--color-muted)]">系统正常</span>
        </div>

        {/* 版权信息 */}
        <div className="px-3">
          <p className="text-[11px] leading-relaxed text-[var(--color-muted)]/60">
            源枢 · 江汉大学信息整合平台
          </p>
        </div>

      </div>
    </aside>
  );
}