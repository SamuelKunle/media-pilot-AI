import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { User, Settings as SettingsIcon, Moon, Sun, Sparkles, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/stores/appStore";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

function AccountAvatar() {
  return (
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground flex items-center justify-center font-semibold text-sm shadow-md ring-2 ring-background">
      D
    </div>
  );
}

function AccountHeader() {
  return (
    <div className="flex items-center gap-3 px-2 py-1.5">
      <AccountAvatar />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">Demo User</p>
        <p className="text-xs text-muted-foreground truncate">demo@example.com</p>
      </div>
    </div>
  );
}

function handleSignOut() {
  toast.success("Signed out", {
    description: "This is a demo — no real session was ended.",
  });
}

export function AccountMenu() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { theme, toggleTheme } = useAppStore();
  const [open, setOpen] = useState(false);

  const trigger = (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full"
      aria-label="Account menu"
    >
      <User className="w-4 h-4" />
    </Button>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>{trigger}</SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl border-border/60 p-0">
          <SheetHeader className="p-5 pb-3 text-left">
            <SheetTitle className="sr-only">Account</SheetTitle>
            <AccountHeader />
          </SheetHeader>
          <div className="px-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] space-y-1">
            <button
              onClick={() => {
                setOpen(false);
                router.push("/settings");
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
            >
              <SettingsIcon className="w-4 h-4 text-muted-foreground" />
              Settings
            </button>
            <button
              onClick={() => {
                toggleTheme();
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted/60 transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-muted-foreground" />
              ) : (
                <Moon className="w-4 h-4 text-muted-foreground" />
              )}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </button>
            <div className="h-px bg-border/60 my-1.5 mx-1" />
            <button
              onClick={() => {
                setOpen(false);
                handleSignOut();
              }}
              className="w-full flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
            <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
              <Sparkles className="w-3.5 h-3.5" />
              Demo prototype — no account required
            </div>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="px-1 pt-1 pb-2">
          <AccountHeader />
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <SettingsIcon className="w-4 h-4 text-muted-foreground" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); toggleTheme(); }}>
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-muted-foreground" />
          ) : (
            <Moon className="w-4 h-4 text-muted-foreground" />
          )}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={(e) => { e.preventDefault(); handleSignOut(); }}
          className="text-destructive focus:text-destructive focus:bg-destructive/10"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-muted-foreground">
          <Sparkles className="w-3 h-3" />
          Demo prototype
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
