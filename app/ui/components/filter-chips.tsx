"use client";

export default function FilterChips({
  options,
  value,
  onChange,
}: {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="分类筛选">
      {options.map((option) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option)}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 ${
              active
                ? "bg-[var(--color-brand-purple)] text-white shadow-sm"
                : "bg-white text-[var(--color-charcoal)]/70 ring-1 ring-slate-200 hover:text-[var(--color-brand-deep-purple)] hover:ring-[var(--color-brand-purple)]/30"
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
