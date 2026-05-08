import { LucideIcon } from "lucide-react";

interface EmptyStateCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EmptyStateCard({ icon: Icon, title, description }: EmptyStateCardProps) {
  return (
    <div className="relative flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-border/70 bg-gradient-to-b from-card to-muted/15 p-8 text-center">
      <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,hsl(var(--primary)/0.10),transparent_45%)]" />
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 shadow-premium">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <p className="mb-1 text-sm font-semibold tracking-tight">{title}</p>
      <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}
