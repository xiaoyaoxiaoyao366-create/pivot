import PivotLogo from '@/app/ui/pivot-logo';
import RegisterForm from '@/app/ui/register-form';
import { Suspense } from 'react';

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#F8FAFC] via-white to-[#F5F3FF] p-4">
      <div className="relative mx-auto flex w-full max-w-[420px] flex-col space-y-6">
        {/* Logo 区域 */}
        <div className="flex flex-col items-center space-y-4">
          <div className="flex items-center justify-center">
            <PivotLogo />
          </div>
          <p className="text-sm text-[#64748B]">欢迎回来，请注册您的账号</p>
        </div>

        {/* 登录表单卡片 */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-8">
          <Suspense>
            <RegisterForm />
          </Suspense>
        </div>

        {/* 底部信息 */}
        <p className="text-center text-xs text-[#94A3B8]">
          登录即表示您同意我们的服务条款
        </p>
      </div>
    </main>
  );
}