'use client';

import { useActionState } from 'react';
import { setUserBanned } from '@/app/lib/actions';
import type { UserManageRow } from '@/app/lib/types';
import { toDate } from '@/app/lib/utils';

function formatTime(value: Date | string) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('zh-CN', { hour12: false });
}

function BanButton({
  userId,
  banned,
  isAdmin,
}: {
  userId: number;
  banned: boolean;
  isAdmin: boolean;
}) {
  const [state, formAction, isPending] = useActionState(setUserBanned, undefined);

  if (isAdmin) {
    return <span className="text-xs text-[var(--color-muted)]">不可封</span>;
  }

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="banned" value={banned ? '0' : '1'} />
      <button
        type="submit"
        disabled={isPending}
        className={`cursor-pointer inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-xs font-medium transition-[background-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${banned
          ? 'bg-[var(--color-lavender-light)] text-[var(--color-brand-deep-purple)] hover:bg-[var(--color-brand-purple)]/15'
          : 'bg-red-50 text-red-700 hover:bg-red-100'
          }`}
      >
        {isPending ? '处理中…' : banned ? '解封' : '封号'}
      </button>
      {state && !state.success ? (
        <p className="text-[11px] text-red-600" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

const thClass =
  'px-3 py-2.5 text-left text-xs font-medium tracking-wide text-[var(--color-muted)]';
const tdClass =
  'px-3 py-2.5 text-sm text-[var(--color-charcoal)] [overflow-wrap:anywhere]';

export default function Table({ users }: { users: UserManageRow[] }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white">
      <table className="min-w-full border-collapse">
        <thead className="border-b border-slate-100 bg-[var(--color-paper)]">
          <tr>
            <th className={thClass}>头像</th>
            <th className={thClass}>昵称</th>
            <th className={thClass}>源枢号</th>
            <th className={thClass}>学号</th>
            <th className={thClass}>手机</th>
            <th className={thClass}>用户组</th>
            <th className={thClass}>状态</th>
            <th className={thClass}>注册时间</th>
            <th className={thClass}>操作</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td
                colSpan={9}
                className="px-3 py-10 text-center text-sm text-[var(--color-muted)]"
              >
                没有匹配的用户
              </td>
            </tr>
          ) : (
            users.map((user) => {
              const banned = Number(user.is_banned) === 1;
              return (
                <tr
                  key={user.id}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className={tdClass}>{user.avatar ? '有' : '—'}</td>
                  <td className={tdClass}>{user.nickname || '—'}</td>
                  <td className={`${tdClass} font-medium`}>{user.username}</td>
                  <td className={tdClass}>{user.sno ?? '—'}</td>
                  <td className={tdClass}>{user.phone || '—'}</td>
                  <td className={tdClass}>{user.user_group}</td>
                  <td className={tdClass}>
                    {banned ? (
                      <span className="text-red-700">已封号</span>
                    ) : (
                      <span className="text-[var(--color-muted)]">正常</span>
                    )}
                  </td>
                  <td className={`${tdClass} whitespace-nowrap`}>
                    {formatTime(user.create_time)}
                  </td>
                  <td className={tdClass}>
                    <BanButton
                      userId={user.id}
                      banned={banned}
                      isAdmin={user.user_group === 'admin'}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
