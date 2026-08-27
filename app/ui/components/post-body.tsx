import { formatPostTime, toDate } from '@/app/lib/utils';
import ExpandablePostText from '@/app/ui/components/expandable-post-text';

interface PostBodyProps {
  title: string;
  authorNickname: string;
  authorQQNumber: number;
  content: string | null;
  postType: string | null;
  isAnonymous: number;
  createTime: Date | string;
  /** 瀑布流卡片：移动端正文最多 6 行，溢出时显示「查看全文」 */
  expandable?: boolean;
  onExpand?: () => void;
}

// 帖子正文（作者头部信息 + 标题 + 内容），列表卡片与翻牌弹窗正面共用
export default function PostBody({
  title,
  authorNickname,
  authorQQNumber,
  content,
  postType,
  isAnonymous,
  createTime,
  expandable = false,
  onExpand,
}: PostBodyProps) {
  const anonymous = Boolean(isAnonymous);
  const displayName = anonymous ? '匿名用户' : authorNickname || '未知用户';
  const initial = displayName.trim().charAt(0) || '匿';
  const body = content?.trim() || '';
  const createdAt = toDate(createTime);
  const createdAtIso = Number.isNaN(createdAt.getTime()) ? undefined : createdAt.toISOString();

  return (
    <>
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
          <h3 className="break-words text-[15px] font-semibold leading-snug tracking-tight text-[var(--color-navy-deep)]">
            {title}
          </h3>
        ) : null}

        {body ? (
          expandable && onExpand ? (
            <div className={title ? 'mt-2' : ''}>
              <ExpandablePostText text={body} onExpand={onExpand} />
            </div>
          ) : (
            <p className={`whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600 ${title ? 'mt-2' : ''}`}>
              {body}
            </p>
          )
        ) : (
          <p className={`text-sm italic text-slate-400 ${title ? 'mt-2' : ''}`}>暂无正文</p>
        )}
      </div>
    </>
  );
}
