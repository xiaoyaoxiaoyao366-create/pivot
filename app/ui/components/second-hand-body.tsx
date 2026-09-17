'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { formatPostTime, formatPriceCent, parseImgsUrl, toDate } from '@/app/lib/utils';
import { CopyToast, useCopyToast } from '@/app/ui/components/copy-toast';
import PostImages from '@/app/ui/components/post-images';
import { useAuth } from '@/app/ui/providers/auth-provider';
import Image from 'next/image';
export interface SecondHandBodyProps {
  postItemName: string;
  priceCent: number | null;
  content: string | null;
  sellingType: string;
  postType: string;
  createTime: Date | string;
  authorNickname: string;
  authorQQNumber: string | number;
  authorAvatar: string | null;
  hasAuthorQQ: boolean;
  imgsUrl?: string | null;
  /** card：列表截断；modal：弹窗完整正文 */
  variant?: 'card' | 'modal';
  /** 弹窗第一行右侧操作（分享 / 关闭） */
  headerActions?: ReactNode;
}

export default function SecondHandBody({
  postItemName,
  priceCent,
  content,
  sellingType,
  postType,
  createTime,
  authorNickname,
  authorQQNumber,
  authorAvatar,
  hasAuthorQQ,
  imgsUrl = null,
  variant = 'card',
  headerActions,
}: SecondHandBodyProps) {
  const { isLoggedIn } = useAuth();
  const { toastMessage, flashToast, mounted } = useCopyToast();
  const pathname = usePathname();
  const isModal = variant === 'modal';
  const displayName = authorNickname || '未知用户';
  const initial = Array.from(displayName.trim())[0] || '?';
  const body = content?.trim() || '';
  const imageUrls = parseImgsUrl(imgsUrl);
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();
  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;
  const priceLabel = formatPriceCent(priceCent);

  const handleCopyQQ = async (e: React.MouseEvent) => {
    if (!isModal) e.stopPropagation();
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
          onClick={isModal ? undefined : (e) => e.stopPropagation()}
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
      <CopyToast message={toastMessage} mounted={mounted} />

      <header className="flex items-start gap-2">
        {sellingType ? (
          <span
            className={`rounded-full px-2 py-0.5 font-medium ${isModal ? 'text-md' : 'text-[14px]'} ${sellingType === '求购'
              ? 'bg-sky-50 text-[var(--color-brand-blue)]'
              : 'bg-emerald-50 text-emerald-700'
              }`}
          >
            {sellingType}
          </span>
        ) : null}
        <h3
          className={`min-w-0 flex-1 break-words py-0.5 tracking-tight text-[var(--color-navy-deep)] ${isModal ? 'text-lg font-bold leading-snug' : 'text-[15px] font-semibold leading-snug'
            }`}
        >
          {postItemName}
        </h3>
        {postType || headerActions ? (
          <div className="flex shrink-0 items-center gap-2">
            {postType ? (
              <span
                className={`rounded-full bg-[var(--color-lavender-light)] font-medium text-[var(--color-brand-deep-purple)] ${isModal ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[11px]'
                  }`}
              >
                {postType}
              </span>
            ) : null}
            {headerActions}
          </div>
        ) : null}
      </header>

      <div className={isModal ? 'mt-5' : 'mt-3'}>
        {isModal ? (
          <div className="rounded-xl bg-gradient-to-b from-slate-50/90 to-white p-4 ring-1 ring-slate-100/80">
            {body ? (
              <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-black">{body}</p>
            ) : (
              <p className="text-[15px] italic text-slate-400">暂无正文</p>
            )}
          </div>
        ) : body ? (
          <p className="line-clamp-6 whitespace-pre-wrap break-words text-sm leading-relaxed text-black md:line-clamp-none">
            {body}
          </p>
        ) : (
          <p className="text-sm italic text-slate-400">暂无正文</p>
        )}
        {imageUrls.length > 0 ? (
          <div className="mt-3">
            <PostImages urls={imageUrls} variant={variant} />
          </div>
        ) : null}
      </div>

      <div className={`flex items-end justify-between gap-3 border-t border-slate-100 ${isModal ? 'mt-5 pt-4' : 'mt-4 pt-3'}`}>
        <div className={`flex min-w-0 items-center ${isModal ? 'gap-3.5' : 'gap-3'}`}>
          <div
            aria-hidden
            className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] font-semibold text-[var(--color-brand-deep-purple)] ring-1 ring-[var(--color-brand-purple)]/15 ${isModal ? 'h-11 w-11 text-base' : 'h-10 w-10 text-sm'
              }`}
          >
            {authorAvatar ? (
              <Image
                src={authorAvatar}
                alt={displayName}
                width={44}
                height={44}
                className="rounded-full"
              />
            ) : initial}
          </div>
          <div className="min-w-0">
            <span className={`block truncate font-medium text-[var(--color-charcoal)] ${isModal ? 'text-base' : 'text-sm'}`}>
              {displayName}
            </span>
            <time className="mt-0.5 block text-xs text-slate-400" dateTime={createdAtIso}>
              {formatPostTime(createTime)}
            </time>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <span
            className={`text-base font-semibold tabular-nums leading-tight ${priceCent == null
              ? 'text-[var(--color-muted)]'
              : 'text-[var(--color-brand-purple)]'
              }`}
          >
            {priceLabel}
          </span>
          {authorContact}
        </div>
      </div>
    </>
  );
}
