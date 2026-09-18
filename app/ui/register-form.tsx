'use client';
import {
  KeyIcon,
  ExclamationCircleIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/app/ui/button';
import { useActionState } from 'react';
import { register } from '@/app/lib/actions';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function RegisterForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/mainpage';
  const [errorMessage, formAction, isPending] = useActionState(
    register,
    undefined,
  );
  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-[#1F2937]">
          注册
        </h2>
        <p className="text-sm text-[#64748B]">
          请输入您的源枢号和密码完成注册
        </p>
      </div>

      <div className="space-y-4">
        {/* 源枢号输入 */}
        <div>
          <label
            className="mb-2 block text-sm font-medium text-[#374151]"
            htmlFor="username"
          >
            源枢号
          </label>
          <div className="relative">
            <input
              className="peer block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-3 pl-11 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              id="username"
              type="text"
              name="username"
              placeholder="请输入源枢号"
              autoComplete="username"
              required
            />
            <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF] transition-colors peer-focus:text-[#936dff]" />
          </div>
        </div>

        {/* 密码输入 */}
        <div>
          <label
            className="mb-2 block text-sm font-medium text-[#374151]"
            htmlFor="firstPassword"
          >
            密码
          </label>
          <div className="relative">
            <input
              className="peer block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-3 pl-11 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              id="firstPassword"
              type="password"
              name="firstPassword"
              placeholder="请输入密码"
              autoComplete="new-password"
              required
              minLength={6}
            />
            <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF] transition-colors peer-focus:text-[#936dff]" />
          </div>
        </div>

        {/* 确认密码输入 */}
        <div>
          <label
            className="mb-2 block text-sm font-medium text-[#374151]"
            htmlFor="secondPassword"
          >
            确认密码
          </label>
          <div className="relative">
            <input
              className="peer block w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] py-3 pl-11 text-sm text-[#1F2937] outline-none transition-all placeholder:text-[#9CA3AF] focus:border-[#936dff] focus:bg-white focus:ring-2 focus:ring-[#936dff]/20"
              id="secondPassword"
              type="password"
              name="secondPassword"
              placeholder="请再次输入密码"
              autoComplete="new-password"
              required
              minLength={6}
            />
            <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF] transition-colors peer-focus:text-[#936dff]" />
          </div>
        </div>
      </div>

      <input type="hidden" name="redirectTo" value={callbackUrl} />

      {/* 注册按钮 */}
      <Button
        className="w-full py-3 text-base font-medium transition-all hover:shadow-lg hover:shadow-[#936dff]/25 active:scale-[0.98]"
        aria-disabled={isPending}
      >
        {isPending ? '注册中...' : '注 册'}
      </Button>

      {/* 错误提示 */}
      <div
        className="flex min-h-[20px] items-center gap-1.5"
        aria-live="polite"
        aria-atomic="true"
      >
        {errorMessage && (
          <>
            <ExclamationCircleIcon className="h-4 w-4 shrink-0 text-red-500" />
            <p className="text-sm text-red-500">{errorMessage}</p>
          </>
        )}
      </div>
      {/* 登录入口 */}
      <div className="text-center">
        <p className="text-sm text-[#64748B]">
          已有账号？{' '}
          <Link
            href="/login"
            className="font-medium text-[#936dff] transition-colors hover:text-[#7c5ce0] hover:underline"
          >
            立即登录
          </Link>
        </p>
      </div>
    </form>
  );
}