import { Suspense } from 'react';
import RegisterForm from '@/app/ui/register-form';
import AuthPageShell from '@/app/ui/components/auth-page-shell';

export default function RegisterPage() {
  return (
    <AuthPageShell subtitle="欢迎回来，请注册您的账号">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthPageShell>
  );
}
