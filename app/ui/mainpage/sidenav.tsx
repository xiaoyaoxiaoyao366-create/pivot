"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/app/ui/providers/auth-provider";
import PivotLogo from "@/app/ui/pivot-logo";
import { logout } from "@/app/lib/actions";
import Link from "next/link";
import {
  HomeIcon,
  NewspaperIcon,
  ShoppingBagIcon,
  Cog6ToothIcon,
  ArrowRightEndOnRectangleIcon,
  CalendarDaysIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
  BugAntIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import NavLink from "@/app/ui/components/NavLink";

const navItems = [
  { name: "首页", href: "/mainpage", icon: HomeIcon },
  { name: "二手资源", href: "/mainpage/resources", icon: ShoppingBagIcon },
  { name: "校园墙", href: "/mainpage/campuswall", icon: NewspaperIcon },
  { name: "活动信息", href: "/mainpage/activities", icon: CalendarDaysIcon },
  { name: "设置", href: "/mainpage/settings", icon: Cog6ToothIcon },
  { name: "用户管理", href: "/mainpage/management", icon: UserGroupIcon, adminOnly: true },
  { name: "功能测试", href: "/mainpage/test", icon: BugAntIcon, adminOnly: true },
];

function isNavActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === "/mainpage") return false;
  return pathname.startsWith(`${href}/`);
}

/** 移动端顶部栏标题：由当前路径推导页面名称 */
function getPageTitle(pathname: string): string {
  if (isNavActive(pathname, "/mainpage/profile")) return "个人主页";
  if (isNavActive(pathname, "/mainpage/test")) return "功能测试";
  return navItems.find((item) => isNavActive(pathname, item.href))?.name ?? "首页";
}

export default function SideNav() {
  const { isLoggedIn, userGroup, username, nickname, avatar } = useAuth();
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileRipples, setProfileRipples] = useState<{ x: number; y: number; id: number }[]>([]);
  const profileLinkRef = useRef<HTMLAnchorElement>(null);
  const nextRippleId = useRef(0);

  const isProfileActive = isNavActive(pathname, "/mainpage/profile");

  const handleProfileClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = profileLinkRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = nextRippleId.current++;
    setProfileRipples((prev) => [...prev, { x, y, id }]);
    setTimeout(() => {
      setProfileRipples((prev) => prev.filter((r) => r.id !== id));
    }, 1200);
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const navBody = (
    <>
      <div className="flex items-center justify-between px-4 pt-6 pb-4 md:px-6 md:pt-8 md:pb-6">
        <PivotLogo size="sm" />
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--color-charcoal)] md:hidden"
          aria-label="关闭菜单"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-2" aria-label="主导航">
        <ul className="space-y-0.5">
          {navItems
            .filter((item) => !item.adminOnly || userGroup === "admin")
            .map((item) => (
              <NavLink
                key={item.name}
                item={item}
                isActive={isNavActive(pathname, item.href)}
              />
            ))}
        </ul>
      </nav>

      <div className="px-4 py-5 space-y-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {isLoggedIn && username ? (
          <>
            <Link
              ref={profileLinkRef}
              href="/mainpage/profile"
              onClick={handleProfileClick}
              aria-current={isProfileActive ? "page" : undefined}
              className={`group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2 transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)] ${isProfileActive
                ? "bg-[var(--color-lavender-light)] shadow"
                : "hover:bg-[var(--color-lavender-light)]/70 hover:shadow"
                }`}
            >
              {profileRipples.map((ripple) => (
                <span
                  key={ripple.id}
                  className="pointer-events-none absolute rounded-full bg-brand-purple animate-ripple ease-in"
                  style={{
                    left: ripple.x,
                    top: ripple.y,
                    width: 10,
                    height: 10,
                    marginLeft: -5,
                    marginTop: -5,
                  }}
                />
              ))}

              {isProfileActive && (
                <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[var(--color-brand-purple)]" />
              )}

              <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] transition-colors duration-150 group-hover:bg-[var(--color-brand-purple)]/15">

                {avatar ? (
                  // 如果有头像，就从上下文中获取头像
                  <img src={avatar} alt="用户头像" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  // 没有头像，就显示默认头像(logo)
                  <UserCircleIcon className="h-5 w-5 text-[var(--color-brand-deep-purple)]" />
                )}

              </div>
              <div className="relative z-10 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className={`truncate text-sm font-medium transition-colors duration-150 group-hover:text-[var(--color-brand-deep-purple)] ${isProfileActive ? "text-[var(--color-brand-deep-purple)]" : "text-[var(--color-charcoal)]"}`}>
                    {nickname ? nickname : username}
                  </p>
                  {userGroup === "admin" && (
                    <span className="shrink-0 rounded-full bg-[var(--color-brand-purple)]/10 px-2 py-0.5 text-xs font-medium text-[var(--color-brand-deep-purple)]">
                      管理员
                    </span>
                  )}
                  {userGroup === "vip" && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                      VIP
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--color-muted)]">已登录</p>
              </div>
            </Link>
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
          </>
        ) : (
          <Link
            href="/login"
            className="group flex w-full items-center gap-3 rounded-lg bg-[var(--color-brand-purple)]/8 px-3 py-2.5 text-sm font-medium text-[var(--color-brand-deep-purple)] transition-all duration-200 ease-out hover:bg-[var(--color-brand-purple)]/15 hover:shadow-[0_4px_12px_-4px_rgba(147,109,255,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)] active:scale-[0.98] cursor-pointer"
          >
            <ArrowRightEndOnRectangleIcon
              className="h-5 w-5 shrink-0 text-[var(--color-brand-purple)] transition-all duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
            <span>登录</span>
          </Link>
        )}

        <div className="border-t border-gray-200" />

        <div className="flex items-center gap-2.5 px-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="text-xs font-medium text-[var(--color-muted)]">系统正常</span>
        </div>

        <div className="px-3">
          <p className="text-[11px] leading-relaxed text-[var(--color-muted)]/60">
            源枢 · 江汉大学信息整合平台
          </p>
        </div>
      </div>
    </>
  );

  return (
    <>
      <header className="flex min-h-14 shrink-0 items-center gap-2 border-b border-slate-200/80 bg-[var(--color-paper)] px-3 pt-[env(safe-area-inset-top)] md:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--color-charcoal)]"
          aria-label="打开菜单"
          aria-expanded={menuOpen}
          aria-controls="app-sidenav"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
        {/* 当前页面标题（视觉居中：两侧等宽占位） */}
        <h1 className="min-w-0 flex-1 truncate text-center text-base font-semibold text-[var(--color-charcoal)]">
          {getPageTitle(pathname)}
        </h1>
        <div className="h-11 w-11 shrink-0" aria-hidden />
      </header>

      {menuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          aria-label="关闭菜单"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        id="app-sidenav"
        data-open={menuOpen}
        className="fixed inset-y-0 left-0 z-50 flex h-dvh w-64 max-w-[85vw] flex-col bg-[var(--color-paper)] shadow transition-transform duration-200 ease-out max-md:-translate-x-full max-md:data-[open=true]:translate-x-0 md:static md:z-auto md:h-full md:w-64 md:max-w-none"
      >
        {navBody}
      </aside>
    </>
  );
}
