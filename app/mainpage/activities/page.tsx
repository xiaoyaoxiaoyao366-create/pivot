import type { Metadata } from "next";
import ActivityBoard from "@/app/ui/activities/activity-board";

export const metadata: Metadata = {
  title: "活动信息",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const params = await searchParams;
  return <ActivityBoard query={params.query || ""} />;
}
