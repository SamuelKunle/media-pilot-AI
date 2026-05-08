import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";

interface StudioPageHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function StudioPageHeader({
  icon: Icon,
  title,
  subtitle,
  action,
}: StudioPageHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border/60 bg-card/70 px-4 py-3 backdrop-blur-xl md:px-6 md:py-3.5">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl gradient-primary shadow-premium ring-1 ring-primary/25">
            <Icon className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight md:text-[1.2rem]">{title}</h1>
            <p className="hidden truncate text-xs text-muted-foreground sm:block md:text-[13px]">{subtitle}</p>
          </div>
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
    </header>
  );
}
