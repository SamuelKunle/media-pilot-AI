import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { MessageSquare, Image, Video, Music } from "lucide-react";

const navItems = [
  { to: "/chat", icon: MessageSquare, label: "Chat" },
  { to: "/image-studio", icon: Image, label: "Image" },
  { to: "/video-studio", icon: Video, label: "Video" },
  { to: "/audio-studio", icon: Music, label: "Audio" },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-3 left-3 right-3 z-50 rounded-2xl border border-border/60 bg-card/85 px-1.5 backdrop-blur-2xl shadow-premium md:hidden">
      <div className="flex h-16 items-center justify-around pb-[env(safe-area-inset-bottom,0px)]">
        {navItems.map((item) => {
          const isActive = pathname === item.to;
          return (
            <Link
              key={item.to}
              href={item.to}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-2 transition-all active:scale-95",
                isActive ? "text-white" : "text-muted-foreground"
              )}
            >
              <div className={cn("rounded-lg p-1.5 transition-colors", isActive && "gradient-primary shadow-premium")}>
                <item.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
