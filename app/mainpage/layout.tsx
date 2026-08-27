import SideNav from "@/app/ui/mainpage/sidenav";
import { AuthProvider } from "@/app/ui/providers/auth-provider";
import { getCurrentUser } from "@/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const isLoggedIn = Boolean(user);

  return (
    <AuthProvider isLoggedIn={isLoggedIn} username={user?.username ?? null}>
      <div className="flex h-dvh flex-col md:flex-row">
        <SideNav />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5">
          {children}
        </main>
      </div>
    </AuthProvider>
  );
}