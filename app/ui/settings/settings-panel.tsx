"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { changeNickname, changeUsername } from "@/app/lib/actions";
import { PageHeader, PageShell, SurfaceCard } from "@/app/ui/components/page-frame";

export function Toggle({
  name,
  checked,
  onChange,
  label,
  description,
}: {
  name: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium text-[var(--color-charcoal)]">
          {label}
        </span>
        <span className="mt-0.5 block text-xs text-[var(--color-muted)]">
          {description}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        name={name}
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 ${checked ? "bg-[var(--color-brand-purple)]" : "bg-slate-200"
          }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${checked ? "translate-x-5" : "translate-x-0"
            }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPanel({
  username,
  nickname,
}: {
  username: string;
  nickname: string;
}) {
  const router = useRouter();
  const [draftUsername, setDraftUsername] = useState(username);
  const [draftNickname, setDraftNickname] = useState(nickname);
  const [notifyReply, setNotifyReply] = useState(true);
  const [notifyActivity, setNotifyActivity] = useState(false);
  const [compactList, setCompactList] = useState(false);

  const [usernameState, usernameAction, isUsernamePending] = useActionState(
    changeUsername,
    undefined,
  );
  const [nicknameState, nicknameAction, isNicknamePending] = useActionState(
    changeNickname,
    undefined,
  );

  useEffect(() => {
    setDraftUsername(username);
  }, [username]);

  useEffect(() => {
    setDraftNickname(nickname);
  }, [nickname]);

  useEffect(() => {
    if (usernameState?.success || nicknameState?.success) {
      router.refresh();
    }
  }, [usernameState, nicknameState, router]);

  return (
    <PageShell>
      <PageHeader
        title="设置"
        description="可更改源枢号与昵称；通知偏好暂为前端演示。"
      />

      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">资料</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <form action={usernameAction} className="space-y-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#374151]" htmlFor="username">
                源枢号
              </label>
              <input
                id="username"
                name="username"
                value={draftUsername}
                onChange={(e) => setDraftUsername(e.target.value)}
                autoComplete="username"
                maxLength={64}
                pattern="[a-zA-Z0-9_]+"
                title="仅支持字母、数字和下划线"
                required
                className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3 text-sm text-[#1F2937] outline-none transition-all focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              />
              <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                仅支持字母、数字和下划线，最长 64 位
              </p>
            </div>
            <button
              type="submit"
              disabled={isUsernamePending}
              className="h-10 w-full rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-all hover:bg-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isUsernamePending ? "保存中..." : "更改源枢号"}
            </button>
            <div className="min-h-[20px]" aria-live="polite" aria-atomic="true">
              {usernameState && !usernameState.success ? (
                <span className="text-sm text-red-500" role="alert">
                  {usernameState.message}
                </span>
              ) : null}
              {usernameState?.success ? (
                <span className="text-sm text-emerald-600" role="status">
                  {usernameState.message}
                </span>
              ) : null}
            </div>
          </form>

          <form action={nicknameAction} className="space-y-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#374151]" htmlFor="nickname">
                昵称
              </label>
              <input
                id="nickname"
                name="nickname"
                value={draftNickname}
                onChange={(e) => setDraftNickname(e.target.value)}
                maxLength={32}
                required
                className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3 text-sm text-[#1F2937] outline-none transition-all focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              />
              <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                支持中文等字符，最长 32 位
              </p>
            </div>
            <button
              type="submit"
              disabled={isNicknamePending}
              className="h-10 w-full rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-all hover:bg-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isNicknamePending ? "保存中..." : "更改昵称"}
            </button>
            <div className="min-h-[20px]" aria-live="polite" aria-atomic="true">
              {nicknameState && !nicknameState.success ? (
                <span className="text-sm text-red-500" role="alert">
                  {nicknameState.message}
                </span>
              ) : null}
              {nicknameState?.success ? (
                <span className="text-sm text-emerald-600" role="status">
                  {nicknameState.message}
                </span>
              ) : null}
            </div>
          </form>
        </div>
      </SurfaceCard>

      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">通知（当前仅供演示）</h2>
        <div className="mt-1 divide-y divide-slate-100">
          <Toggle
            name="notifyReply"
            checked={notifyReply}
            onChange={setNotifyReply}
            label="评论回复"
            description="有人回复你的帖子时提醒"
          />
          <Toggle
            name="notifyActivity"
            checked={notifyActivity}
            onChange={setNotifyActivity}
            label="活动提醒"
            description="已报名活动开始前通知"
          />
          <Toggle
            name="compactList"
            checked={compactList}
            onChange={setCompactList}
            label="紧凑列表"
            description="仅演示开关，暂不改变其他页面"
          />
        </div>
      </SurfaceCard>
    </PageShell>
  );
}
