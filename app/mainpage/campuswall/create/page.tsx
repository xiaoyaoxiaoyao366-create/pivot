// 创建路由
import CreateForm from '@/app/ui/campuswall/create-form';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Create Post'
}
export default async function Page() {
  return (
    <>
      <main>
        <CreateForm />
      </main>
    </>
  );
}