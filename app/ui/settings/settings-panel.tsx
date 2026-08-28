"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { handleUpdateDatabase } from "@/app/lib/actions";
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

function UpdateDatabaseSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="cursor-pointer rounded-full bg-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "执行中..." : "更新数据库"}
    </button>
  );
}

export default function SettingsPanel({
  username,
  children,
}: {
  username: string;
  children?: React.ReactNode;
}) {
  const [nickname, setNickname] = useState(username);
  const [notifyReply, setNotifyReply] = useState(true);
  const [notifyActivity, setNotifyActivity] = useState(false);
  const [compactList, setCompactList] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <PageShell>
      <PageHeader
        title="设置"
        description="个人资料与通知偏好。保存为前端演示，不会写入服务器。"
      />

      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">资料</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#374151]" htmlFor="username">
              源枢号
            </label>
            <input
              id="username"
              value={username}
              readOnly
              className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3 text-sm text-[#9CA3AF] outline-none"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-[#374151]" htmlFor="nickname">
              昵称
            </label>
            <input
              id="nickname"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setSaved(false);
              }}
              className="block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3 text-sm text-[#1F2937] outline-none transition-all focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSaved(true)}
            className="h-10 w-full rounded-xl bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-all hover:bg-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)]/40 focus-visible:ring-offset-2 active:scale-[0.98] sm:w-auto"
          >
            保存资料
          </button>
          {saved ? (
            <span className="text-sm text-emerald-600" role="status">
              已在本地记下（未提交服务器）
            </span>
          ) : null}
        </div>
      </SurfaceCard>

      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">通知</h2>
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

      <SurfaceCard hover={false}>
        <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">开发者</h2>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          调试用。会读取本地示例数据并在服务端打印，正式功能请勿依赖此按钮。
        </p>
        <form action={handleUpdateDatabase} className="mt-4">
          <UpdateDatabaseSubmit />
        </form>
      </SurfaceCard>

      {children}
    </PageShell>
  );
}
