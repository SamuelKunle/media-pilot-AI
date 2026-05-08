import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/appStore";
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  MessageSquare,
  Image,
  Video,
  Music,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Logo } from "@/components/Logo";

const toolSuites: { label: string; icon: LucideIcon; to: string }[] = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
  { label: "Chat", icon: MessageSquare, to: "/chat" },
  { label: "Image Studio", icon: Image, to: "/image-studio" },
  { label: "Video Studio", icon: Video, to: "/video-studio" },
  { label: "Audio Studio", icon: Music, to: "/audio-studio" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, setSidebarCollapsed } = useAppStore();

  const isActive = (path: string) => pathname === path;

  return (
    <aside className={cn("hidden md:flex fixed top-0 left-0 z-40 h-screen flex-col border-r border-border/40 bg-card/65 backdrop-blur-2xl transition-all duration-300", sidebarCollapsed ? "w-16" : "w-[264px]")}>
      <div className="h-16 flex items-center justify-between px-3 shrink-0 border-b border-border/30">
        {!sidebarCollapsed ? (
          <>
            <Logo size="sm" className="px-1" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50"
              onClick={() => setSidebarCollapsed(true)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
          </>
        ) : null}
      </div>

      {/* Collapsed view */}
      {sidebarCollapsed && (
        <div className="flex-1 flex flex-col items-center py-3 gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-xl mb-1 text-muted-foreground hover:bg-muted/50"
            onClick={() => setSidebarCollapsed(false)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

          {toolSuites.map((suite) => (
            <Tooltip key={suite.to} delayDuration={0}>
              <TooltipTrigger asChild>
                <Link
                  href={suite.to}
                  className={cn(
                    "flex items-center justify-center w-10 h-10 rounded-xl transition-all",
                    isActive(suite.to)
                      ? "gradient-primary text-white shadow-premium"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  )}
                >
                  <suite.icon className="w-[18px] h-[18px]" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                {suite.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      )}

      {/* Expanded view */}
      {!sidebarCollapsed && (
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-2 py-4">
            <p className="text-[11px] font-medium text-muted-foreground mb-1.5 px-2 uppercase tracking-wider">
              Studio Tools
            </p>
            <nav className="space-y-0.5">
              {toolSuites.map((suite) => (
                <Link
                  key={suite.to}
                  href={suite.to}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all",
                    isActive(suite.to)
                      ? "gradient-primary text-white shadow-premium"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                >
                  <suite.icon className="w-4 h-4" />
                  <span className="flex-1">{suite.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </ScrollArea>
      )}

      {/* Footer */}
      <div className="border-t border-border/30 bg-background/30 p-3">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl text-[13px] transition-all",
            isActive("/settings")
              ? "gradient-primary text-white"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
            sidebarCollapsed && "justify-center"
          )}
        >
          <Settings className="w-4 h-4" />
          {!sidebarCollapsed && <span>Settings</span>}
        </Link>
      </div>
    </aside>
  );
}
