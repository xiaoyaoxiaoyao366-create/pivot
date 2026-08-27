import type { Metadata } from "next";
import { getCurrentUsername } from "@/auth";
import HomeDashboard from "@/app/ui/home/dashboard";

export const metadata: Metadata = {
  title: "首页",
};

export default async function Page() {
  const username = (await getCurrentUsername()) || "同学";
  return <HomeDashboard username={username} />;
}
