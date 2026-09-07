// 创建路由
import CreateForm from '@/app/ui/campuswall/create-form';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: '发布帖子'
}
export default async function Page() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <CreateForm />
    </div>
  );
}
