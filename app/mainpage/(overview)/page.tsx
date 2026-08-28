import type { Metadata } from "next";
import { getCurrentUserJWTname } from "@/auth";
import HomeDashboard from "@/app/ui/home/dashboard";

export const metadata: Metadata = {
  title: "首页",
};

export default async function Page() {
  const username = (await getCurrentUserJWTname()) || "同学";
  return <HomeDashboard username={username} />;
}
