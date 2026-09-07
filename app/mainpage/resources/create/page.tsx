// 二手帖发布路由（对位 mainpage/campuswall/create）
import SecondHandCreateForm from '@/app/ui/resources/second-hand-create-form';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '发布二手帖',
};

export default async function Page() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <SecondHandCreateForm />
    </div>
  );
}
