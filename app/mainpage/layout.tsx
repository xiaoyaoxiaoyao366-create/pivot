import SideNav from "@/app/ui/mainpage/sidenav";
import { AuthProvider } from "@/app/ui/providers/auth-provider";
import { getCurrentUserJWTP } from "@/auth";
import { fetchUserById } from "@/app/lib/dal";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUserJWTP();
  const isLoggedIn = Boolean(user);
  const userinfo = await fetchUserById(user?.userId ?? 0);
  const userGroup = userinfo?.user_group ?? null;
  const username = userinfo?.username ?? null;
  const nickname = userinfo?.nickname ?? null;
  const avatar = userinfo?.avatar ?? null;
  const userQQNumber = userinfo?.user_qq_number ?? null;
  return (
    <AuthProvider
      isLoggedIn={isLoggedIn}
      username={username}
      nickname={nickname}
      userGroup={userGroup}
      avatar={avatar}
      userQQNumber={userQQNumber}
    >
      <div className="flex h-dvh flex-col md:flex-row">
        <SideNav />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5">
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}