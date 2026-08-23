import SideNav from "@/app/ui/mainpage/sidenav";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-row h-screen">
      <div className="w-full flex-none md:w-64">
        <SideNav />
      </div>
      <main className="flex-1 overflow-y-auto p-5">
        {children}
      </main>
    </div>
  );
}