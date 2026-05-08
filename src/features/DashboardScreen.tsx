import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { Sparkles, ArrowRight, MessageSquare, Image, Video, Music, Wand2, History, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const cards = [
  { id: "chat", title: "AI Chat", desc: "Have natural conversations with advanced AI models", icon: MessageSquare, to: "/chat", gradient: "from-blue-500/20 to-indigo-500/20", iconBg: "bg-blue-500", span: "col-span-2 row-span-2" },
  { id: "image", title: "Image Studio", desc: "Generate & transform images", icon: Image, to: "/image-studio", gradient: "from-violet-500/20 to-purple-500/20", iconBg: "bg-violet-500", span: "col-span-1 row-span-1" },
  { id: "video", title: "Video Studio", desc: "Create videos from text", icon: Video, to: "/video-studio", gradient: "from-orange-500/20 to-amber-500/20", iconBg: "bg-orange-500", span: "col-span-1 row-span-1" },
  { id: "audio", title: "Audio Studio", desc: "Text-to-speech & sound design", icon: Music, to: "/audio-studio", gradient: "from-emerald-500/20 to-teal-500/20", iconBg: "bg-emerald-500", span: "col-span-2 row-span-1" },
];

export default function DashboardScreen() {
  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full">
        <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-6 md:py-8">
          <div className="rounded-3xl border border-border/60 bg-card/70 p-6 backdrop-blur-xl md:p-8">
            <div className="mb-4">
              <Badge className="rounded-full border-primary/20 bg-primary/10 px-3 py-1.5 text-primary">
                <Sparkles className="mr-1.5 h-3 w-3" />
                MediaPilot AI
              </Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight md:text-5xl">What will you create <span className="gradient-text">today?</span></h1>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
              Build campaigns, scripts, visuals, and audio in one cinematic AI workspace.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild className="rounded-xl gradient-primary text-white"><Link href="/chat">Start Chat</Link></Button>
              <Button asChild variant="outline" className="rounded-xl"><Link href="/image-studio">Generate Image</Link></Button>
              <Button asChild variant="outline" className="rounded-xl"><Link href="/video-studio">Create Video</Link></Button>
              <Button asChild variant="outline" className="rounded-xl"><Link href="/audio-studio">Make Audio</Link></Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {cards.map((card) => (
              <Link key={card.id} href={card.to} className={cn("bento-card group relative min-h-[150px] overflow-hidden rounded-3xl border border-border/70 p-5", card.id === "chat" && "md:col-span-2 md:min-h-[220px]")}>
                <div className={cn("absolute inset-0 bg-gradient-to-br opacity-40", card.gradient)} />
                <div className="relative z-10">
                  <div className={cn("icon-box mb-3 h-11 w-11 rounded-xl", card.iconBg)}><card.icon className="h-5 w-5 text-white" /></div>
                  <h3 className="text-lg font-semibold">{card.title}</h3>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">{card.desc}</p>
                  <div className="mt-4 inline-flex items-center text-sm font-medium text-primary transition-transform group-hover:translate-x-1">
                    Open <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-3xl border border-border/70 bg-card/80 p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4 text-primary" /> Recent creations</p>
              <p className="text-xs text-muted-foreground">No projects yet. Generate your first output to see history here.</p>
            </div>
            <div className="rounded-3xl border border-border/70 bg-card/80 p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Workflow className="h-4 w-4 text-primary" /> Suggested workflows</p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>Write a script → Generate video storyboard</li>
                <li>Create image concept → Refine composition</li>
                <li>Draft narration → Generate voiceover</li>
              </ul>
            </div>
            <div className="rounded-3xl border border-border/70 bg-card/80 p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><Wand2 className="h-4 w-4 text-primary" /> Studio status</p>
              <p className="text-xs text-muted-foreground">All tools online. Ready for creative generation.</p>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
