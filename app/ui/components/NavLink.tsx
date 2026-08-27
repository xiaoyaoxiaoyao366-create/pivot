import Link from "next/link";
import { useState, useRef, useCallback } from 'react'
import type { ComponentType } from "react";

interface RippleState {
  x: number;
  y: number;
  id: number;
}

export interface NavItem {
  name: string;
  href: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export default function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const [ripples, setRipples] = useState<RippleState[]>([]);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const nextId = useRef(0);

  const handleClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = linkRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = nextId.current++;
    setRipples((prev) => [...prev, { x, y, id }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 1200);
  }, []);

  const Icon = item.icon;

  return (
    <li key={item.name}>
      <Link
        ref={linkRef}
        href={item.href}
        onClick={handleClick}
        className={`
          group relative flex items-center gap-3 rounded-lg px-3 py-3
          text-sm font-medium transition-colors duration-150 ease-out
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-[var(--color-brand-purple)]/40
          focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-paper)]
          overflow-hidden md:py-2.5
          ${isActive
            ? "bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)] shadow"
            : "text-[var(--color-charcoal)]/70 hover:shadow hover:text-[var(--color-brand-deep-purple)]"
          }
        `}
        aria-current={isActive ? "page" : undefined}
      >
        {/* 涟漪效果 */}
        {ripples.map((ripple) => (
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

        {/* 活跃指示器 */}
        {isActive && (
          <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[var(--color-brand-purple)]" />
        )}

        <Icon
          className={`
            relative z-10 h-5 w-5 shrink-0 transition-colors duration-150
            ${isActive
              ? "text-[var(--color-brand-purple)]"
              : "text-[var(--color-muted)] group-hover:text-[var(--color-brand-purple)]/70"
            }
          `}
          aria-hidden={true}
        />

        <span className="relative z-10">
          {item.name}
          {/* 悬停下划线 */}
          <span
            className={`
              absolute -bottom-px left-0 h-px bg-[var(--color-brand-purple)]
              transition-all duration-200 ease-out
              ${isActive ? "w-full" : "w-0 group-hover:w-full"}
            `}
          />
        </span>
      </Link>
    </li>
  );
}