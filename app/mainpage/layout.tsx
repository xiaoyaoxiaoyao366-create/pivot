import SideNav from "@/app/ui/mainpage/sidenav";
import { AuthProvider } from "@/app/ui/providers/auth-provider";
import { getCurrentUserJWT } from "@/auth";
import { fetchUserByUsername } from "@/app/lib/dal";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUserJWT();
  const isLoggedIn = Boolean(user);
  const userinfo = await fetchUserByUsername(user?.username ?? '');
  const userGroup = userinfo?.user_group ?? null;
  return (
    <AuthProvider isLoggedIn={isLoggedIn} username={user?.username ?? null} userGroup={userGroup}>
      <div className="flex h-dvh flex-col md:flex-row">
        <SideNav />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5">
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}