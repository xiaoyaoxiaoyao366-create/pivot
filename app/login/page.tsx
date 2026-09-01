import { Suspense } from 'react';
import LoginForm from '@/app/ui/login-form';
import AuthPageShell from '@/app/ui/components/auth-page-shell';

export default function LoginPage() {
  return (
    <AuthPageShell subtitle="欢迎回来，请登录您的账号">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthPageShell>
  );
}
