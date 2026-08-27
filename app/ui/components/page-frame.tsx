import type { ReactNode } from "react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl space-y-5">{children}</div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--color-charcoal)]">
          {title}
        </h1>
        {description ? (
          <p className="text-sm text-[var(--color-muted)]">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function SurfaceCard({
  children,
  className = "",
  hover = true,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5 ${
        hover
          ? "group transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)]"
          : ""
      } ${className}`}
    >
      {hover ? (
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[var(--color-brand-purple)] to-[var(--color-brand-blue)] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
      ) : null}
      {children}
    </div>
  );
}
