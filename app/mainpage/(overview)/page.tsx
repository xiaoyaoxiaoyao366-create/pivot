import type { Metadata } from "next";
import { getCurrentUserJWTPname } from "@/auth";
import {
  fetchHomeHotPosts,
  fetchTodaySecondHandPosts,
} from "@/app/lib/dal";
import HomeDashboard from "@/app/ui/home/dashboard";

export const metadata: Metadata = {
  title: "首页",
};

export default async function Page() {
  const username = (await getCurrentUserJWTPname()) || "同学";

  const [todaySecondHand, hotResult] = await Promise.all([
    fetchTodaySecondHandPosts(6),
    fetchHomeHotPosts(5, 30),
  ]);

  return (
    <HomeDashboard
      username={username}
      todaySecondHand={todaySecondHand.map((p) => ({
        postId: p.postId,
        postItemName: p.postItemName,
        priceCent: p.priceCent,
        sellingType: p.sellingType,
        postType: p.postType,
      }))}
      hotPosts={hotResult.posts.map((p) => ({
        postId: p.postId,
        title: p.title,
        postType: p.postType,
        praiseCount: Number(p.praiseCount) || 0,
      }))}
      hotPostsDayOffset={hotResult.dayOffset}
    />
  );
}
