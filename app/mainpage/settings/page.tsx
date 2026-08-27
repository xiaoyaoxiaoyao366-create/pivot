import type { Metadata } from "next";
import { getCurrentUsername } from "@/auth";
import SettingsPanel from "@/app/ui/settings/settings-panel";

export const metadata: Metadata = {
  title: "设置",
};

export default async function Page() {
  const username = (await getCurrentUsername()) || "";
  return <SettingsPanel username={username} />;
}
