'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { formatPostTime, parseImgsUrl, toDate } from '@/app/lib/utils';
import { CopyToast, useCopyToast } from '@/app/ui/components/copy-toast';
import ExpandablePostText from '@/app/ui/components/expandable-post-text';
import PostImages from '@/app/ui/components/post-images';
import { useAuth } from '@/app/ui/providers/auth-provider';

interface PostBodyProps {
  title: string;
  authorNickname: string;
  authorQQNumber: string | number;
  authorAvatar: string | null;
  hasAuthorQQ: boolean;
  content: string | null;
  postType: string | null;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date | string;
  /** 瀑布流卡片：移动端正文最多 6 行，溢出时显示「查看全文」 */
  expandable?: boolean;
  onExpand?: () => void;
  /** modal：展开弹窗正面，更大字号与间距 */
  variant?: 'card' | 'modal';
  /** 弹窗头部右侧操作（关闭） */
  headerActions?: ReactNode;
}

// 帖子正文（作者头部信息 + 标题 + 内容），列表卡片与翻牌弹窗正面共用
export default function PostBody({
  title,
  authorNickname,
  authorQQNumber,
  authorAvatar,
  hasAuthorQQ,
  content,
  postType,
  isAnonymous,
  imgsUrl,
  createTime,
  expandable = false,
  onExpand,
  variant = 'card',
  headerActions,
}: PostBodyProps) {
  const { isLoggedIn } = useAuth();
  const { toastMessage, flashToast, mounted } = useCopyToast();
  const pathname = usePathname();
  const isModal = variant === 'modal';
  const anonymous = Boolean(isAnonymous);
  const displayName = anonymous ? '匿名用户' : authorNickname || '未知用户';
  const initial = Array.from(displayName.trim())[0] || '匿';
  const body = content?.trim() || '';
  const imageUrls = parseImgsUrl(imgsUrl);
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();
  const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;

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
    if (anonymous) return null;
    if (isLoggedIn && authorQQNumber) {
      return (
        <button
          type="button"
          onClick={handleCopyQQ}
          title="点击复制 QQ 号"
          className="truncate text-xs text-slate-400 transition-colors hover:text-[var(--color-brand-purple)] cursor-pointer hover:bg-lavender-light py-1 px-2 rounded-md"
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

  const bodyContent = body ? (
    expandable && onExpand ? (
      <ExpandablePostText text={body} onExpand={onExpand} />
    ) : (
      <p
        className={`whitespace-pre-wrap break-words text-black ${isModal ? 'text-[15px] leading-7' : 'text-sm leading-relaxed'
          }`}
      >
        {body}
      </p>
    )
  ) : (
    <p className={`italic text-slate-400 ${isModal ? 'text-[15px]' : 'text-sm'}`}>暂无正文</p>
  );

  return (
    <>
      <CopyToast message={toastMessage} mounted={mounted} />
      <header className={`flex items-start ${isModal ? 'gap-3.5' : 'gap-3'}`}>
        <div
          aria-hidden
          className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] font-semibold text-[var(--color-brand-deep-purple)] ring-1 ring-[var(--color-brand-purple)]/15 ${isModal ? 'h-11 w-11 text-base' : 'h-10 w-10 text-sm'
            }`}
        >
          {!anonymous && authorAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={authorAvatar} alt="" className="h-full w-full rounded-full object-cover" />
          ) : (
            initial
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-x-2 gap-y-1">
            <span className={`min-w-0 truncate font-medium text-[var(--color-charcoal)] ${isModal ? 'text-base' : 'text-sm'}`}>
              {displayName}
            </span>
            {authorContact}
            {postType || headerActions ? (
              <div className="ml-auto flex shrink-0 items-center gap-2">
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
          </div>
          <time className="mt-1 block text-xs text-slate-400" dateTime={createdAtIso}>
            {formatPostTime(createTime)}
          </time>
        </div>
      </header>

      <div className={isModal ? 'mt-5' : 'mt-4'}>
        {title ? (
          <h3
            className={`break-words tracking-tight text-[var(--color-navy-deep)] ${isModal ? 'text-lg font-bold leading-snug' : 'text-[15px] font-semibold leading-snug'
              }`}
          >
            {title}
          </h3>
        ) : null}

        {isModal ? (
          <div
            className={`rounded-xl bg-gradient-to-b from-slate-50/90 to-white p-4 ring-1 ring-slate-100/80 ${title ? 'mt-3' : ''
              }`}
          >
            {bodyContent}
          </div>
        ) : (
          <div className={title ? 'mt-2' : ''}>{bodyContent}</div>
        )}

        {imageUrls.length > 0 ? (
          <div className="mt-3">
            <PostImages urls={imageUrls} variant={variant} />
          </div>
        ) : null}
      </div>
    </>
  );
}
