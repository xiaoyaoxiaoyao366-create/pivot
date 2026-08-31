'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { shareSecondHandPost } from '@/app/lib/actions';
import { formatPostTime, toDate } from '@/app/lib/utils';
import ShareButton from '@/app/ui/components/share-button';
import { CopyToast, useCopyToast } from '@/app/ui/components/copy-toast';
import { useAuth } from '@/app/ui/providers/auth-provider';

function formatPriceLabel(priceCent: number | null | undefined): string {
  if (priceCent == null) return '面议';
  const yuan = priceCent / 100;
  if (Number.isInteger(yuan)) return `¥${yuan}`;
  return `¥${yuan.toFixed(2)}`;
}

export interface SecondHandModalProps {
  postId: number;
  postItemName: string;
  priceCent: number | null;
  content: string | null;
  sellingType: string;
  postType: string;
  createTime: Date | string;
  authorNickname: string;
  authorQQNumber: string | number;
  hasAuthorQQ: boolean;
  shareCount: number;
  visible: boolean;
  onClose: () => void;
}

export default function SecondHandModal({
  postId,
  postItemName,
  priceCent,
  content,
  sellingType,
  postType,
  createTime,
  authorNickname,
  authorQQNumber,
  hasAuthorQQ,
  shareCount,
  visible,
  onClose,
}: SecondHandModalProps) {
  const { isLoggedIn } = useAuth();
  const { toastMessage, flashToast, mounted } = useCopyToast();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const displayName = authorNickname || '未知用户';
  const initial = Array.from(displayName.trim())[0] || '?';
  const body = content?.trim() || '';
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();
  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;
  const priceLabel = formatPriceLabel(priceCent);

  const buildShareUrl = (id: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('secondHandPostId', String(id));
    return `${window.location.origin}/mainpage/resources?${params.toString()}`;
  };

  const handleCopyQQ = async () => {
    try {
      await navigator.clipboard.writeText(String(authorQQNumber));
      flashToast('QQ号已复制到剪切板');
    } catch {
      flashToast('复制失败，请手动复制');
    }
  };

  const authorContact = (() => {
    if (isLoggedIn && authorQQNumber) {
      return (
        <button
          type="button"
          onClick={handleCopyQQ}
          title="点击复制 QQ 号"
          className="truncate text-xs text-slate-400 transition-colors hover:bg-[var(--color-lavender-light)] hover:text-[var(--color-brand-purple)] cursor-pointer rounded-md px-2 py-1"
        >
          QQ {authorQQNumber}
        </button>
      );
    }
    if (!isLoggedIn && hasAuthorQQ) {
      return (
        <Link
          href={loginHref}
          className="shrink-0 text-xs text-[var(--color-brand-purple)] transition-colors hover:text-[var(--color-brand-deep-purple)] hover:underline"
        >
          登录后可见 QQ
        </Link>
      );
    }
    return null;
  })();

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={postItemName}
        className={`relative flex w-full max-w-lg max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl transition-transform duration-300 ${
          visible ? 'scale-100' : 'scale-90'
        }`}
      >
        <CopyToast message={toastMessage} mounted={mounted} />

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-400 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-sm transition-colors hover:bg-white hover:text-slate-600 cursor-pointer"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-12 sm:px-5 sm:pb-5">
          <header className="flex items-start gap-2 pr-8">
            {sellingType ? (
              <span
                className={`rounded-full px-2 py-0.5 text-[14px] font-medium ${
                  sellingType === '求购'
                    ? 'bg-sky-50 text-[var(--color-brand-blue)]'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {sellingType}
              </span>
            ) : null}
            <h3 className="min-w-0 flex-1 break-words text-[15px] py-0.5 font-semibold leading-snug tracking-tight text-[var(--color-navy-deep)]">
              {postItemName}
            </h3>
            {postType ? (
              <span className="shrink-0 rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                {postType}
              </span>
            ) : null}
          </header>

          <div className="mt-3">
            {body ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-black">
                {body}
              </p>
            ) : (
              <p className="text-sm italic text-slate-400">暂无正文</p>
            )}
          </div>

          <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] text-sm font-semibold text-[var(--color-brand-deep-purple)] ring-1 ring-[var(--color-brand-purple)]/15"
              >
                {initial}
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-medium text-[var(--color-charcoal)]">
                  {displayName}
                </span>
                <time className="mt-0.5 block text-xs text-slate-400" dateTime={createdAtIso}>
                  {formatPostTime(createTime)}
                </time>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span
                className={`text-base font-semibold tabular-nums leading-tight ${
                  priceCent == null
                    ? 'text-[var(--color-muted)]'
                    : 'text-[var(--color-brand-purple)]'
                }`}
              >
                {priceLabel}
              </span>
              {authorContact}
            </div>
          </div>
        </div>

        <footer className="mt-auto flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 px-4 py-3 sm:px-5 text-slate-400">
          <ShareButton
            postId={postId}
            shareCount={shareCount}
            label="分享"
            buildShareUrl={buildShareUrl}
            onShareCounted={shareSecondHandPost}
          />
        </footer>
      </div>
    </div>
  );
}
