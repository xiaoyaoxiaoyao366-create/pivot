"use client";

export interface PostCardProps {
  postId: number;
  title: string;
  authorUsername: string;
  authorNickname: string;
  authorQQNumber: number;
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date | string;
}

function toDate(value: Date | string) {
  return value instanceof Date ? value : new Date(value);
}

function formatPostTime(value: Date | string) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";

  const diff = Date.now() - date.getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "刚刚";
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`;
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`;
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`;

  return date.toLocaleDateString("zh-CN", {
    month: "numeric",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

function displayCount(value: number) {
  if (value >= 10_000) return `${(value / 10_000).toFixed(1).replace(/\.0$/, "")}万`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export default function PostCard({
  title,
  authorQQNumber,
  authorNickname,
  content,
  postType,
  viewCount,
  praiseCount,
  commentCount,
  shareCount,
  isAnonymous,
  createTime,
}: PostCardProps) {
  const anonymous = Boolean(isAnonymous);
  const displayName = anonymous ? "匿名用户" : authorNickname || "未知用户";
  const initial = displayName.trim().charAt(0) || "匿";
  const body = content?.trim() || "";
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)]">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[var(--color-brand-purple)] to-[var(--color-brand-blue)] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />

      <header className="flex items-start gap-3">
        <div
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] text-sm font-semibold text-[var(--color-brand-deep-purple)] ring-1 ring-[var(--color-brand-purple)]/15"
        >
          {initial}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-[var(--color-charcoal)]">
              {displayName}
            </span>
            {!anonymous && authorQQNumber ? (
              <span className="truncate text-xs text-slate-400">QQ {authorQQNumber}</span>
            ) : null}
            {postType ? (
              <span className="ml-auto shrink-0 rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                {postType}
              </span>
            ) : null}
          </div>
          <time className="mt-0.5 block text-xs text-slate-400" dateTime={createdAtIso}>
            {formatPostTime(createTime)}
          </time>
        </div>
      </header>

      <div className="mt-4">
        {title ? (
          <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-[var(--color-navy-deep)]">
            {title}
          </h3>
        ) : null}

        {body ? (
          <p className={`whitespace-pre-wrap text-sm leading-relaxed text-slate-600 ${title ? "mt-2" : ""} line-clamp-6`}>
            {body}
          </p>
        ) : (
          <p className={`text-sm italic text-slate-400 ${title ? "mt-2" : ""}`}>暂无正文</p>
        )}
      </div>

      <footer className="mt-4 flex items-center gap-1 border-t border-slate-100 pt-3 text-slate-400">
        <span className="mr-auto inline-flex items-center gap-1.5 px-1.5 text-xs">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.964-7.178z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>{displayCount(viewCount)}</span>
        </span>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
          </svg>
          <span>{displayCount(praiseCount)}</span>
        </button>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.76 9.76 0 01-2.555-.337L3 21l1.395-3.72C3.512 16.042 3 14.574 3 13.125 3 8.569 7.03 4.875 12 4.875S21 8.569 21 13.125z" />
          </svg>
          <span>{displayCount(commentCount)}</span>
        </button>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
          </svg>
        </button>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-sky-50 hover:text-[var(--color-brand-blue)]"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
          </svg>
          <span>{displayCount(shareCount)}</span>
        </button>
      </footer>
    </article>
  );
}
