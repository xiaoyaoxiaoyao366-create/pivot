import type { Metadata } from "next";
import { getCurrentUserJWTPname } from "@/auth";
import SettingsPanel from "@/app/ui/settings/settings-panel";

export const metadata: Metadata = {
  title: "设置",
};

export default async function Page() {
  const username = (await getCurrentUserJWTPname()) || "";
  return <SettingsPanel username={username} />;
}
