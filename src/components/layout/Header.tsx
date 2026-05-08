import { useAppStore } from "@/stores/appStore";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "./AccountMenu";
import { Logo } from "@/components/Logo";

export function Header() {
  const { theme, toggleTheme, sidebarCollapsed } = useAppStore();

  return (
    <header
      className={`fixed top-0 right-0 z-[80] h-14 border-b border-border/40 bg-card/55 backdrop-blur-xl transition-all duration-300 md:h-16 ${
        sidebarCollapsed ? "left-0 md:left-16" : "left-0 md:left-[264px]"
      }`}
    >
      <div className="h-full flex items-center justify-between gap-2 px-3 sm:px-4 md:px-6">
        <Logo size="sm" className="md:hidden" />
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
        <AccountMenu />
      </div>
    </header>
  );
}
