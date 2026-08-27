import SideNav from "@/app/ui/mainpage/sidenav";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <SideNav />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-5">
        {children}
      </main>
    </div>
  );
}
