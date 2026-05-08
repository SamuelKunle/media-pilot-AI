import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TabItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface StudioTabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
}

export function StudioTabs({ items, value, onChange }: StudioTabsProps) {
  return (
    <div className="grid w-full grid-cols-1 gap-2 rounded-3xl border border-border/70 bg-card/80 p-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Button
          key={item.id}
          type="button"
          variant="ghost"
          onClick={() => onChange(item.id)}
          className={cn(
            "h-11 justify-start rounded-2xl px-3 text-sm",
            value === item.id
              ? "gradient-primary text-white shadow-premium ring-1 ring-white/20"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
          )}
        >
          <item.icon className="mr-2 h-4 w-4" />
          {item.label}
        </Button>
      ))}
    </div>
  );
}
