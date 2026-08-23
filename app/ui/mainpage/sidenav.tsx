"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import PivotLogo from "@/app/ui/pivot-logo";

const navItems = [
  { name: "首页", href: "/mainpage" },
  { name: "校园墙", href: "/mainpage/campuswall" },
  { name: "二手资源系统", href: "/mainpage/resources" },
  { name: "设置", href: "/mainpage/settings" },
  { name: "登出", href: "/mainpage/logout" },
];

export default function SideNav() {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col border-r border-slate-200 bg-[var(--color-paper)]">
      <div className="px-5 py-6 flex">
        <PivotLogo />
      </div>

      {/* 导航链接 */}
      <nav className="flex-1 px-4 py-2">
        <ul className="space-y-1">
          {/* 找到item中的每一项输出 */}
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`
                    group relative flex items-center rounded-lg px-3 py-2.5 text-sm font-medium
                    transition-all duration-150 ease-out
                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-pink)] focus-visible:ring-offset-2
                    ${isActive
                      ? "bg-white text-[var(--color-brand-blue)] shadow-sm"
                      : "text-slate-600 hover:bg-white hover:text-[var(--color-brand-blue)] hover:shadow-sm"
                    }
                  `}
                  aria-current={isActive ? "page" : undefined}
                >
                  {/* 活跃指示条 */}
                  <span
                    className={`
                      absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full
                      bg-[var(--color-brand-pink)]
                      transition-all duration-200 ease-out
                      ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-60"}
                    `}
                  />

                  {/* 链接文字 */}
                  <span className="relative ml-2">
                    {item.name}
                    {/* 悬停下划线 */}
                    <span
                      className={`
                        absolute -bottom-0.5 left-0 h-px bg-[var(--color-brand-pink)]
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

      {/* 底部信息 */}
      <div className="border-t border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="text-xs font-medium text-slate-500">系统正常</span>
        </div>
        <div className="mt-2 text-[11px] text-slate-400">
          源枢 · 江汉大学信息整合平台
        </div>
      </div>
    </div>
  );
}