'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { formatPostTime, toDate } from '@/app/lib/utils';
import { CopyToast, useCopyToast } from '@/app/ui/components/copy-toast';
import { useAuth } from '@/app/ui/providers/auth-provider';
import { useSecondHandModal } from '@/app/hooks/use-second-hand-modal';
import SecondHandModal from '@/app/ui/components/second-hand-modal';

function formatPriceLabel(priceCent: number | null | undefined): string {
  if (priceCent == null) return '面议';
  const yuan = priceCent / 100;
  if (Number.isInteger(yuan)) return `¥${yuan}`;
  return `¥${yuan.toFixed(2)}`;
}

export interface SecondHandCardProps {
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
  openSecondHandPostId?: number | null;
}

export default function SecondHandCard({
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
  shareCount = 0,
  openSecondHandPostId = null,
}: SecondHandCardProps) {
  const { isLoggedIn } = useAuth();
  const { toastMessage, flashToast, mounted: toastMounted } = useCopyToast();
  const pathname = usePathname();
  const modal = useSecondHandModal({ postId, openSecondHandPostId });
  const displayName = authorNickname || '未知用户';
  const initial = Array.from(displayName.trim())[0] || '?';
  const body = content?.trim() || '';
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();
  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;
  const priceLabel = formatPriceLabel(priceCent);

  const handleCopyQQ = async (e: React.MouseEvent) => {
    e.stopPropagation();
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
          onClick={(e) => e.stopPropagation()}
          className="shrink-0 text-xs text-[var(--color-brand-purple)] transition-colors hover:text-[var(--color-brand-deep-purple)] hover:underline"
        >
          登录后可见 QQ
        </Link>
      );
    }
    return null;
  })();

  return (
    <>
      <article
        role="button"
        tabIndex={0}
        onClick={() => modal.open()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            modal.open();
          }
        }}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out hover:scale-101 hover:border-[var(--color-brand-purple)]/30 hover:shadow-[0_16px_32px_-16px_rgba(147,109,255,0.45)] sm:p-5"
      >
        <CopyToast message={toastMessage} mounted={toastMounted} />

        <header className="flex items-start gap-2">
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
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
            {postType ? (
              <span className="rounded-full bg-[var(--color-lavender-light)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-brand-deep-purple)]">
                {postType}
              </span>
            ) : null}
          </div>
        </header>

        <div className="mt-3">
          {body ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-black line-clamp-6 md:line-clamp-none">
              {body}
            </p>
          ) : (
            <p className="text-sm italic text-slate-400">暂无正文</p>
          )}
        </div>

        <footer className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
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
        </footer>
      </article>

      {modal.mounted ? (
        <SecondHandModal
          postId={postId}
          postItemName={postItemName}
          priceCent={priceCent}
          content={content}
          sellingType={sellingType}
          postType={postType}
          createTime={createTime}
          authorNickname={authorNickname}
          authorQQNumber={authorQQNumber}
          hasAuthorQQ={hasAuthorQQ}
          shareCount={shareCount}
          visible={modal.visible}
          onClose={modal.close}
        />
      ) : null}
    </>
  );
}
