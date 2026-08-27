import type { Metadata } from "next";
import ResourceBoard from "@/app/ui/resources/resource-board";

export const metadata: Metadata = {
  title: "二手资源",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const params = await searchParams;
  return <ResourceBoard query={params.query || ""} />;
}
