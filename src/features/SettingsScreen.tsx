import { AppLayout } from "@/components/layout/AppLayout";
import { useAppStore } from "@/stores/appStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Moon, Sun, User, Palette, Info, Sparkles, Check, Bell, Mail, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function SectionHeader({ icon: Icon, title, description }: { icon: typeof User; title: string; description: string }) {
  return <div className="flex items-start gap-4 mb-8"><div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/15 to-accent/10 border border-primary/10 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-primary" /></div><div className="min-w-0"><h2 className="text-xl font-semibold tracking-tight">{title}</h2><p className="text-sm text-muted-foreground mt-0.5">{description}</p></div></div>;
}
function PremiumCard({ children }: { children: React.ReactNode }) { return <div className="relative rounded-2xl border border-border/60 bg-card/80 backdrop-blur-sm p-6 md:p-8 shadow-sm overflow-hidden"><div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />{children}</div>; }
function ToggleRow({ icon: Icon, title, description, checked, onChange }: { icon: typeof Bell; title: string; description: string; checked: boolean; onChange: (v: boolean) => void; }) {
  return <div className="flex items-center justify-between gap-4 py-3.5"><div className="flex items-start gap-3 min-w-0"><div className="w-9 h-9 rounded-lg bg-muted/60 border border-border/60 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-muted-foreground" /></div><div className="min-w-0"><p className="text-sm font-medium">{title}</p><p className="text-xs text-muted-foreground mt-0.5">{description}</p></div></div><button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors", checked ? "bg-primary" : "bg-muted border border-border/60")}><span className={cn("inline-block h-5 w-5 transform rounded-full bg-background shadow-sm transition-transform", checked ? "translate-x-[22px]" : "translate-x-[2px]")} /></button></div>;
}

export default function SettingsScreen() {
  const { theme, toggleTheme } = useAppStore();
  const [name, setName] = useState("Demo User");
  const [email, setEmail] = useState("demo@example.com");
  const [tab, setTab] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [notifs, setNotifs] = useState({ push: true, email: false, product: true });
  const handleThemePick = (next: "light" | "dark") => { if (theme !== next) { toggleTheme(); toast.success(next === "dark" ? "Dark mode enabled" : "Light mode enabled"); } };

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full"><div className="max-w-3xl mx-auto px-4 md:px-8 pt-10 md:pt-16 pb-20"><div className="mb-8"><div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-4"><Sparkles className="w-3 h-3 text-primary" />Account</div><h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">Settings</h1></div>
        <div id="settings-tabs" className="scroll-mt-20"><Tabs value={tab} onValueChange={setTab} className="w-full"><TabsList className="mx-0 w-max md:w-auto"><TabsTrigger value="profile" className="px-4"><User className="w-3.5 h-3.5" />Profile</TabsTrigger><TabsTrigger value="appearance" className="px-4"><Palette className="w-3.5 h-3.5" />Appearance</TabsTrigger><TabsTrigger value="about" className="px-4"><Info className="w-3.5 h-3.5" />About</TabsTrigger></TabsList>
          <TabsContent value="profile"><PremiumCard><SectionHeader icon={User} title="Profile" description="Local-only — nothing is saved to a server." /><div className="space-y-5"><div className="grid sm:grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="name">Display name</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" /></div><div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" /></div></div><Separator /><ToggleRow icon={Bell} title="Push notifications" description="Real-time alerts in the app." checked={notifs.push} onChange={(v) => setNotifs((n) => ({ ...n, push: v }))} /><ToggleRow icon={Mail} title="Email updates" description="Weekly product news & tips." checked={notifs.email} onChange={(v) => setNotifs((n) => ({ ...n, email: v }))} /><ToggleRow icon={MessageSquare} title="Product announcements" description="Major new features and changes." checked={notifs.product} onChange={(v) => setNotifs((n) => ({ ...n, product: v }))} /><div className="flex justify-end pt-2"><Button type="button" disabled={saving} className="h-10 px-5" onClick={() => { setSaving(true); setTimeout(() => { setSaving(false); toast.success("Profile saved"); }, 700); }}>{saving ? "Saving..." : <><Check className="w-4 h-4" />Save changes</>}</Button></div></div></PremiumCard></TabsContent>
          <TabsContent value="appearance"><PremiumCard><SectionHeader icon={Palette} title="Appearance" description="Pick the look that's easiest on your eyes." /><div className="grid grid-cols-2 gap-3">{(["light", "dark"] as const).map((t) => <button key={t} type="button" onClick={() => handleThemePick(t)} className={cn("group relative rounded-xl border p-4 text-left transition-all", theme === t ? "border-primary/60 bg-primary/5 shadow-sm" : "border-border/60 bg-card/50")}><div className="flex items-center gap-2">{t === "dark" ? <Moon className="w-4 h-4 text-muted-foreground" /> : <Sun className="w-4 h-4 text-muted-foreground" />}<span className="text-sm font-medium capitalize">{t}</span></div></button>)}</div></PremiumCard></TabsContent>
          <TabsContent value="about"><PremiumCard><SectionHeader icon={Info} title="About" description="MediaPilot AI — AI media creation workspace." /><p className="text-sm text-muted-foreground leading-relaxed">Chat, Image Studio, Video Studio, and Audio Studio in one product experience.</p><Separator className="my-6" /><div className="rounded-xl border border-border/60 bg-muted/20 p-4"><span className="font-semibold">MediaPilot AI · Preview</span></div></PremiumCard></TabsContent>
        </Tabs></div>
      </div></div>
    </AppLayout>
  );
}
