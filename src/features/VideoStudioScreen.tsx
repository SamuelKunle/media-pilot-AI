import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAIGenerate } from "@/hooks/useAIGenerate";
import { toast } from "sonner";
import { Video, Sparkles, Trash2, Copy, RefreshCw, Film } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { EmptyStateCard } from "@/components/studio/EmptyStateCard";
import { audioSpeech } from "@/lib/audioSpeech";

const durations = [{ value: "4", label: "4 sec" }, { value: "6", label: "6 sec" }, { value: "8", label: "8 sec" }];
const aspectRatios = [{ value: "auto", label: "Auto-detect (recommended)" }, { value: "16:9", label: "16:9 Landscape" }, { value: "9:16", label: "9:16 Portrait" }, { value: "1:1", label: "1:1 Square" }];

export default function VideoStudioScreen() {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState("8");
  const [aspectRatio, setAspectRatio] = useState("auto");
  const [voice, setVoice] = useState("alloy");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const { generate, isLoading, result } = useAIGenerate({ toolSlug: "text-to-video", toolName: "Text to Video", category: "creative" });

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return toast.error("Please describe the video you want");
    await generate(`Create a detailed video production script and storyboard for:\n"${prompt}"\n\nDuration: ${duration} seconds\nAspect Ratio: ${aspectRatio}\n\nProvide:\n1. Scene-by-scene storyboard with timestamps\n2. Camera movements and angles\n3. Visual effects and transitions\n4. Color grading and mood\n5. Sound design suggestions\n6. Narration/text overlay recommendations`);
  };

  const handleGenerateVoiceover = async () => {
    if (!prompt.trim()) return toast.error("Please describe the video first");
    setIsAudioLoading(true);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    try {
      const out = await audioSpeech({
        input: `Voiceover for a ${duration}-second video (${aspectRatio}): ${prompt.trim()}`,
        voice,
        response_format: "mp3",
      });
      setAudioUrl(out.url);
      toast.success("Voiceover generated");
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Voiceover generation failed");
    } finally {
      setIsAudioLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full max-w-full">
        <StudioPageHeader icon={Video} title="Video Studio" subtitle="Create cinematic storyboards and production scripts." />
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-4 py-5 md:gap-6 md:px-6 md:py-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <div>
              <p className="mb-1 text-sm font-medium">Video concept</p>
              <p className="mb-2 text-xs text-muted-foreground">Describe scenes, camera movement, and emotional tone.</p>
              <Textarea placeholder="A neon-lit city alley where a courier runs through rain..." value={prompt} onChange={(e) => setPrompt(e.target.value)} className="min-h-[140px] resize-none rounded-2xl border-border/70 bg-background/70" />
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Duration</p>
              <div className="grid grid-cols-3 gap-2">
                {durations.map((d) => (
                  <Button key={d.value} variant={duration === d.value ? "default" : "outline"} size="sm" onClick={() => setDuration(d.value)} className={cn("h-11 rounded-xl", duration === d.value && "gradient-primary text-white shadow-premium")}>
                    {d.label}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Aspect ratio</p>
              <Select value={aspectRatio} onValueChange={setAspectRatio}>
                <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{aspectRatios.map((ar) => <SelectItem key={ar.value} value={ar.value}>{ar.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Voiceover voice</p>
              <Select value={voice} onValueChange={setVoice}>
                <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="alloy">Alloy</SelectItem>
                  <SelectItem value="echo">Echo</SelectItem>
                  <SelectItem value="fable">Fable</SelectItem>
                  <SelectItem value="onyx">Onyx</SelectItem>
                  <SelectItem value="nova">Nova</SelectItem>
                  <SelectItem value="shimmer">Shimmer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
              Workflow idea: script with Chat, then storyboard here, then one-click voiceover preview.
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="h-10 rounded-xl text-destructive hover:text-destructive sm:w-auto" onClick={() => setPrompt("")}><Trash2 className="mr-1 h-4 w-4" />Clear</Button>
              <Button className="h-10 flex-1 rounded-xl gradient-primary text-white shadow-premium" onClick={handleGenerate} disabled={isLoading}>
                {isLoading ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />} Generate Storyboard
              </Button>
            </div>
            <Button className="h-10 w-full rounded-xl" variant="secondary" onClick={() => void handleGenerateVoiceover()} disabled={isAudioLoading}>
              {isAudioLoading ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
              Generate Voiceover Audio
            </Button>
          </div>
          <div className="rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            {result && <div className="mb-3 flex justify-end gap-1"><Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(result); toast.success("Copied to clipboard"); }}><Copy className="mr-1 h-4 w-4" />Copy</Button><Button variant="ghost" size="sm" onClick={handleGenerate}><RefreshCw className="mr-1 h-4 w-4" />Redo</Button></div>}
            <ScrollArea className="min-h-[420px]">
              {isLoading && !result ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full skeleton-shimmer" />
                  <Skeleton className="h-4 w-[90%] skeleton-shimmer" />
                  <Skeleton className="h-4 w-[85%] skeleton-shimmer" />
                  <Skeleton className="h-20 w-full mt-4 skeleton-shimmer" />
                </div>
              ) : result ? (
                <div className="space-y-4">
                  {audioUrl ? <audio controls src={audioUrl} className="w-full" /> : null}
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">{result}</div>
                </div>
              ) : (
                <EmptyStateCard icon={Film} title="Storyboard output will appear here" description="Describe your scene and generate a cinematic script." />
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
