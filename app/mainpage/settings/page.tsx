import type { Metadata } from "next";
import { getCurrentUserJWTP } from "@/auth";
import { fetchUserById } from "@/app/lib/dal";
import SettingsPanel from "@/app/ui/settings/settings-panel";

export const metadata: Metadata = {
  title: "设置",
};

export default async function Page() {
  const jwt = await getCurrentUserJWTP();
  const user = jwt ? await fetchUserById(jwt.userId) : null;
  return (
    <SettingsPanel
      username={user?.username ?? ""}
      nickname={user?.nickname ?? ""}
      avatar={user?.avatar ?? null}
      userQQNumber={user?.user_qq_number ?? null}
    />
  );
}
