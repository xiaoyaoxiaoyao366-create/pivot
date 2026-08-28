import Image from 'next/image';
import { notFound } from 'next/navigation';
import { requireAuth } from '@/auth';
import { fetchUserById, fetchPraisedPostsByUser, fetchFavoritedPostsByUser } from '@/app/lib/dal';
import { toDate } from '@/app/lib/utils';
import type { User } from '@/app/lib/types/user';
import type { PostCardDB } from '@/app/lib/types';
import PostCard from '@/app/ui/components/post-card';
import type { ComponentType } from 'react';
import {
  UserCircleIcon,
  HeartIcon,
  BookmarkIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';

function GroupBadge({ group }: { group: string }) {
  if (group === 'admin') {
    return (
      <span className="shrink-0 rounded-full bg-[var(--color-brand-purple)]/10 px-2 py-0.5 text-xs font-medium text-[var(--color-brand-deep-purple)]">
        管理员
      </span>
    );
  }
  if (group === 'vip') {
    return (
      <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
        VIP
      </span>
    );
  }
  return null;
}

function formatRegisterTime(value: Date | string) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '未知';
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  const display =
    value === null || value === undefined || value === '' ? '未填写' : String(value);
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
      <dt className="shrink-0 text-sm text-[var(--color-muted)]">{label}</dt>
      <dd
        className={`truncate text-sm font-medium ${display === '未填写'
          ? 'text-[var(--color-muted)]/70'
          : 'text-[var(--color-charcoal)]'
          }`}
      >
        {display}
      </dd>
    </div>
  );
}

// 我喜欢的 / 我收藏的：渲染数据库查询到的帖子，空列表时展示占位说明
function PostListSection({
  title,
  description,
  icon: Icon,
  posts,
  isAdmin,
}: {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  posts: PostCardDB[];
  isAdmin: boolean;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
      <header className="mb-4 flex items-center gap-2">
        <Icon className="h-5 w-5 text-[var(--color-brand-purple)]" />
        <h2 className="text-base font-semibold text-[var(--color-charcoal)]">{title}</h2>
      </header>
      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-12 text-center">
          <Icon className="h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-medium text-[var(--color-muted)]">暂无内容</p>
          <p className="text-xs text-[var(--color-muted)]/70">{description}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.postId}
              {...post}
              authorNickname={post.authorNickname || post.authorUsername || '未知用户'}
              hasAuthorQQ={Boolean(post.authorQQNumber && String(post.authorQQNumber).trim())}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function ProfilePage() {
  const { userId } = await requireAuth('/mainpage/profile');
  const user: User | null = await fetchUserById(userId);
  if (!user) notFound();

  // 并行取当前用户点赞过 / 收藏过的帖子
  const [praisedPosts, favoritedPosts] = await Promise.all([
    fetchPraisedPostsByUser(userId),
    fetchFavoritedPostsByUser(userId),
  ]);
  const isAdmin = user.user_group === 'admin';

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* 顶部用户卡片 */}
      <section className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:gap-6 sm:p-8">
        {user.avatar ? (
          <Image
            src={user.avatar}
            alt={`${user.nickname || user.username} 的头像`}
            width={96}
            height={96}
            unoptimized
            className="h-24 w-24 shrink-0 rounded-full border border-slate-200/80 object-cover shadow-sm"
          />
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[var(--color-lavender-light)] shadow-sm">
            <UserCircleIcon className="h-14 w-14 text-[var(--color-brand-deep-purple)]" />
          </div>
        )}
        <div className="min-w-0 space-y-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 className="truncate text-2xl font-bold text-[var(--color-charcoal)]">
              {user.nickname || user.username}
            </h1>
            <GroupBadge group={user.user_group} />
          </div>
          <p className="flex items-center justify-center gap-1.5 text-sm text-[var(--color-muted)] sm:justify-start">
            <CalendarDaysIcon className="h-4 w-4" aria-hidden="true" />
            注册于 {formatRegisterTime(user.create_time)}
          </p>
        </div>
      </section>

      {/* 信息列表区 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <h2 className="mb-2 px-1 text-base font-semibold text-[var(--color-charcoal)] sm:px-0">
          基本信息
        </h2>
        <dl className="divide-y divide-slate-100">
          <InfoRow label="用户名" value={user.username} />
          <InfoRow label="昵称" value={user.nickname} />
          <InfoRow label="QQ 号" value={user.user_qq_number} />
          <InfoRow label="学号" value={user.sno} />
          <InfoRow label="手机号" value={user.phone} />
        </dl>
      </section>

      {/* 我喜欢的 / 我收藏的 */}
      <div className="grid gap-4 md:grid-cols-2">
        <PostListSection
          title="我喜欢的"
          description="你点赞过的帖子会展示在这里"
          icon={HeartIcon}
          posts={praisedPosts}
          isAdmin={isAdmin}
        />
        <PostListSection
          title="我收藏的"
          description="你收藏的帖子会展示在这里"
          icon={BookmarkIcon}
          posts={favoritedPosts}
          isAdmin={isAdmin}
        />
      </div>
    </div>
  );
}
