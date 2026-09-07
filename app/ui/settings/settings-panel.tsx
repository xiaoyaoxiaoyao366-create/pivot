/* Hallmark · pre-emit critique: P4 H5 E4 S5 R5 V5
 * genre: editorial · macrostructure: Split Studio · tone: utilitarian
 * theme: existing-brand (Geist + brand-purple) · designed-as-app
 * enrichment: none · nav: inherited SideNav · footer: none
 */
"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { changeAvatar, changeNickname, changeUsername, changeUserQQNumber } from "@/app/lib/actions";
import { PageShell } from "@/app/ui/components/page-frame";
import Image from "next/image";

const fieldClass =
  "block w-full min-w-0 rounded-lg border border-[var(--color-navy-light)]/35 bg-[var(--color-paper)] px-3 py-3 text-sm text-[var(--color-charcoal)] outline-none transition-[border-color,box-shadow,background-color] duration-150 focus:border-[var(--color-brand-purple)] focus:bg-white focus:ring-2 focus:ring-[var(--color-brand-purple)]/25";

const saveButtonClass =
  "inline-flex h-10 min-w-0 items-center justify-center rounded-lg bg-[var(--color-brand-purple)] px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-[var(--color-brand-deep-purple)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)] focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0";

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
      <span className="min-w-0">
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
        className={`relative mt-0.5 h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-purple)] focus-visible:ring-offset-2 ${checked ? "bg-[var(--color-brand-purple)]" : "bg-[var(--color-navy-light)]/40"
          }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-[var(--color-cream)] shadow-sm transition-transform duration-150 motion-reduce:transition-none ${checked ? "translate-x-5" : "translate-x-0"
            }`}
        />
      </button>
    </div>
  );
}
/** 显示状态信息 */
function FieldStatus({
  state,
}: {
  state: { success: boolean; message: string } | undefined;
}) {
  return (
    <div className="min-h-5" aria-live="polite" aria-atomic="true">
      {/* 如果不成功，就显示错误消息 */}
      {state && !state.success ? (
        <span className="text-sm text-red-600" role="alert">
          {state.message}
        </span>
      ) : null}
      {/* 如果成功，就显示成功消息 */}
      {state?.success ? (
        <span className="text-sm text-[var(--color-brand-blue)]" role="status">
          {state.message}
        </span>
      ) : null}
    </div>
  );
}

export default function SettingsPanel({
  username,
  nickname,
  avatar,
  userQQNumber,
}: {
  username: string;
  nickname: string;
  avatar: string | null;
  userQQNumber: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [draftUsername, setDraftUsername] = useState(username);
  const [draftNickname, setDraftNickname] = useState(nickname);
  const [draftUserQQNumber, setDraftUserQQNumber] = useState(userQQNumber?.toString() ?? "");
  const [notifyReply, setNotifyReply] = useState(true);
  const [notifyActivity, setNotifyActivity] = useState(false);
  const [compactList, setCompactList] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(avatar);

  const [usernameState, usernameAction, isUsernamePending] = useActionState(
    changeUsername,
    undefined,
  );
  const [nicknameState, nicknameAction, isNicknamePending] = useActionState(
    changeNickname,
    undefined,
  );
  const [userQQNumberState, userQQNumberAction, isUserQQNumberPending] = useActionState(
    changeUserQQNumber,
    undefined,
  );

  const [avatarState, avatarAction, isAvatarPending] = useActionState(
    changeAvatar,
    undefined,
  );

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    // 从当前事件中获取文件
    const file = event.target.files?.[0];
    if (!file) return;
    // FileReader 是浏览器原生提供的Web API，用于读取文件内容
    const reader = new FileReader();
    // 注册一个事件，上传后就设置avatarUrl为reader.result
    reader.onload = () => setAvatarUrl(reader.result as string);
    // 设定读取文件的规则：将其转换为base64编码的data URL
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    setDraftUsername(username);
  }, [username]);

  useEffect(() => {
    setDraftNickname(nickname);
  }, [nickname]);

  useEffect(() => {
    setAvatarUrl(avatar);
  }, [avatar]);
  // 每当用户名、昵称或头像状态发生变化时，刷新页面
  useEffect(() => {
    if (usernameState?.success || nicknameState?.success || avatarState?.success) {
      router.refresh();
    }
  }, [usernameState, nicknameState, avatarState, router]);

  if (!username) {
    const loginHref = `/login?callbackUrl=${encodeURIComponent(pathname)}`;
    return (
      <PageShell>
        <section className="grid gap-8 pt-4 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-end sm:gap-12">
          <div className="min-w-0">
            <h1 className="min-w-0 [overflow-wrap:anywhere] text-2xl font-semibold tracking-tight text-[var(--color-charcoal)] sm:text-3xl">
              请先登录
            </h1>
            <p className="mt-3 max-w-[36rem] text-sm leading-relaxed text-[var(--color-muted)]">
              源枢号和昵称绑在账号上。登录后才能改资料、看通知偏好。
            </p>
            <Link
              href={loginHref}
              className={`${saveButtonClass} mt-6 w-full sm:w-auto`}
            >
              去登录
            </Link>
          </div>
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="grid items-start gap-10 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-12">
        <aside className="min-w-0 sm:sticky sm:top-4">
          <p className="text-lg font-medium tracking-wide text-black p-2">
            设置
          </p>
          {avatarUrl ? (
            // data URL 和本地 /avatars 都用 img，避免 next/image 还要配域名
            // eslint-disable-next-line @next/next/no-img-element
            // 如果有头像，就从url中获取头像
            <img
              src={avatarUrl}
              alt="用户头像"
              className="mx-auto h-24 w-24 rounded-full object-cover sm:h-40 sm:w-40"
            />
          ) : (
            // 没有头像，就显示默认头像(logo)
            <Image
              src="/logo.png"
              loading="eager"
              width={160}
              height={160}
              className="mx-auto h-24 w-24 rounded-full object-cover sm:h-40 sm:w-40"
              alt="用户头像"
            />
          )}
          <form action={avatarAction} className="mt-6 space-y-2">
            <label htmlFor="avatar" className={`${saveButtonClass} w-full sm:w-auto ${isAvatarPending ? 'pointer-events-none opacity-60' : ''}`}>
              {isAvatarPending ? '保存中…' : '上传头像'}
            </label>
            <input
              id="avatar"
              name="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              disabled={isAvatarPending}
              onChange={(event) => {
                handleAvatarChange(event);
                event.currentTarget.form?.requestSubmit();
              }}
            />
            {/* 显示头像状态信息 */}
            <FieldStatus state={avatarState} />
          </form>
          <h1 className="mt-2 min-w-0 [overflow-wrap:anywhere] text-2xl font-semibold tracking-tight text-[var(--color-charcoal)]">
            {username}
          </h1>
          <p className="mt-1 min-w-0 [overflow-wrap:anywhere] text-sm text-[var(--color-muted)]">
            {nickname || "未设昵称"}
          </p>
          <p className="mt-6 max-w-[20rem] text-xs leading-relaxed text-[var(--color-muted)]">
            可更改源枢号与昵称。
          </p>
        </aside>

        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">
              资料
            </h2>
            <div className="mt-5 grid gap-8 sm:grid-cols-2">
              <form action={usernameAction} className="space-y-3">
                <div>
                  <label
                    className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]"
                    htmlFor="username"
                  >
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
                    className={fieldClass}
                  />
                  <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                    仅支持字母、数字和下划线，最长 64 位
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isUsernamePending}
                  className={`${saveButtonClass} w-full sm:w-auto`}
                >
                  {isUsernamePending ? "保存中…" : "更改源枢号"}
                </button>
                <FieldStatus state={usernameState} />
              </form>

              <form action={nicknameAction} className="space-y-3">
                <div>
                  <label
                    className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]"
                    htmlFor="nickname"
                  >
                    昵称
                  </label>
                  <input
                    id="nickname"
                    name="nickname"
                    value={draftNickname}
                    onChange={(e) => setDraftNickname(e.target.value)}
                    maxLength={32}
                    required
                    className={fieldClass}
                  />
                  <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                    支持中文等字符，最长 32 位
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isNicknamePending}
                  className={`${saveButtonClass} w-full sm:w-auto`}
                >
                  {isNicknamePending ? "保存中…" : "更改昵称"}
                </button>
                <FieldStatus state={nicknameState} />
              </form>
              <form action={userQQNumberAction} className="space-y-3">
                <div>
                  <label
                    className="mb-2 block text-sm font-medium text-[var(--color-charcoal)]"
                    htmlFor="userQQNumber"
                  >
                    QQ号
                  </label>
                  <input
                    id="userQQNumber"
                    name="userQQNumber"
                    value={draftUserQQNumber}
                    onChange={(e) => setDraftUserQQNumber(e.target.value)}
                    maxLength={11}
                    className={fieldClass}
                  />
                  <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                    可留空；填写时仅数字，最长 11 位
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isUserQQNumberPending}
                  className={`${saveButtonClass} w-full sm:w-auto`}
                >
                  {isUserQQNumberPending ? "保存中…" : "更改QQ号"}
                </button>
                <FieldStatus state={userQQNumberState} />
              </form>
            </div>
          </section>

          <section className="border-t border-[var(--color-navy-light)]/25 pt-8">
            <h2 className="text-sm font-semibold text-[var(--color-charcoal)]">
              通知（当前仅供演示）
            </h2>
            <div className="mt-1 divide-y divide-[var(--color-navy-light)]/20">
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
          </section>
        </div>
      </div>
    </PageShell >
  );
}
