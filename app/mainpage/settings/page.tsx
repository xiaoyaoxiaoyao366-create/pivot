import type { Metadata } from "next";
import { getCurrentUserJWTP, getCurrentUserJWTPname } from "@/auth";
import { fetchUserById } from "@/app/lib/dal/users";
import SettingsPanel from "@/app/ui/settings/settings-panel";
import QqSyncPanel from "@/app/ui/settings/qq-sync-panel";

export const metadata: Metadata = {
  title: "设置",
};

export default async function Page() {
  const username = (await getCurrentUserJWTPname()) || "";
  const user = await getCurrentUserJWTP();
  const userinfo = user ? await fetchUserById(user.userId) : null;
  const isAdmin = userinfo?.user_group === "admin";

  return (
    <SettingsPanel username={username}>
      {isAdmin ? <QqSyncPanel /> : null}
    </SettingsPanel>
  );
}
