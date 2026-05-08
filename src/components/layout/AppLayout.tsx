import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileNav } from "./MobileNav";
import { Toaster } from "@/components/ui/sonner";
import { useAppStore } from "@/stores/appStore";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { sidebarCollapsed } = useAppStore();

  return (
    <div className="min-h-screen flex w-full overflow-x-hidden bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10 gradient-mesh" />
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,hsl(var(--primary)/0.12),transparent_35%),radial-gradient(circle_at_80%_90%,hsl(var(--cyan)/0.1),transparent_30%)]" />
      <Sidebar />
      <div
        className="hidden md:block shrink-0 transition-all duration-300"
        style={{ width: sidebarCollapsed ? "64px" : "264px" }}
      />
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        <Header />
        <main className="flex-1 pt-14 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:pt-16 md:pb-0">
          {children}
        </main>
      </div>
      <MobileNav />
      <Toaster position="top-center" />
    </div>
  );
}