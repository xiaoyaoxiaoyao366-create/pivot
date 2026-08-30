import type { Metadata } from "next";
import Link from "next/link";
import ActivityBoard from "@/app/ui/activities/activity-board";
import { PageHeader, PageShell, SurfaceCard } from "@/app/ui/components/page-frame";
import { getCurrentUserJWTP } from "@/auth";
import { fetchUserById } from "@/app/lib/dal";

export const metadata: Metadata = {
  title: "活动信息",
};

function UnderDevelopment() {
  return (
    <PageShell>
      <PageHeader title="活动信息" />
      <SurfaceCard hover={false} className="mx-auto max-w-md text-center">
        <p className="text-base font-medium text-[var(--color-charcoal)]">
          当前页面正在开发
        </p>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          功能尚未开放，敬请期待！
        </p>
        <Link
          href="/mainpage"
          className="mt-6 inline-flex rounded-full bg-[var(--color-brand-blue)] px-4 py-2 text-sm font-medium text-white transition duration-200 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]/40 focus-visible:ring-offset-2"
        >
          返回主页
        </Link>
      </SurfaceCard>
    </PageShell>
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const currentUser = await getCurrentUserJWTP();
  const userinfo = await fetchUserById(currentUser?.userId ?? 0);
  const isAdmin = userinfo?.user_group === "admin";

  if (!isAdmin) {
    return <UnderDevelopment />;
  }

  const params = await searchParams;
  return <ActivityBoard query={params.query || ""} />;
}
