import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, PageShell, SurfaceCard } from '@/app/ui/components/page-frame';
import { getCurrentUserJWTP } from '@/auth';
import { fetchUserById } from '@/app/lib/dal';
import { fetchQceGroupsForAdmin } from '@/app/lib/actions';
import QceGroupsPanel from '@/app/ui/admin/qce-groups-panel';

export const metadata: Metadata = {
  title: '项目管理',
};

function NoPermission() {
  return (
    <PageShell>
      <PageHeader title="项目管理" />
      <SurfaceCard hover={false} className="mx-auto max-w-md text-center">
        <p className="text-base font-medium text-[var(--color-charcoal)]">
          没有访问权限
        </p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          该页面仅管理员可见。
        </p>
        <Link
          href="/mainpage"
          className="mt-6 inline-flex rounded-full bg-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:shadow-lg"
        >
          返回主页
        </Link>
      </SurfaceCard>
    </PageShell>
  );
}

export default async function QceGroupsPage() {
  const currentUser = await getCurrentUserJWTP();
  const userinfo = await fetchUserById(currentUser?.userId ?? 0);
  if (userinfo?.user_group !== 'admin') {
    return <NoPermission />;
  }

  const data = await fetchQceGroupsForAdmin();

  return (
    <PageShell>
      <PageHeader
        title="项目管理"
        description="选择 QCE 定时同步要拉取消息的聊天群，保存后下一轮拉取生效。"
      />
      <QceGroupsPanel
        loadSuccess={data.success}
        loadMessage={data.message}
        groups={data.groups}
        selected={data.selected}
        initialRunning={data.running}
        initialLast={data.last}
      />
    </PageShell>
  );
}
