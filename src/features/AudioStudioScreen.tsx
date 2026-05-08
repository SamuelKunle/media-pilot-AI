import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Music, Volume2, Copy, RefreshCw, AudioLines } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { EmptyStateCard } from "@/components/studio/EmptyStateCard";
import { audioSpeech } from "@/lib/audioSpeech";

const voices = [
  { id: "alloy", name: "Alloy" },
  { id: "echo", name: "Echo" },
  { id: "fable", name: "Fable" },
  { id: "onyx", name: "Onyx" },
  { id: "nova", name: "Nova" },
  { id: "shimmer", name: "Shimmer" },
];

export default function AudioStudioScreen() {
  const [text, setText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("alloy");
  const [isLoading, setIsLoading] = useState(false);
  const [notes, setNotes] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleGenerate = async () => {
    if (!text.trim()) return toast.error("Please enter some text");
    setIsLoading(true);
    setNotes(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    try {
      const input = text.trim();
      const out = await audioSpeech({
        input,
        voice: selectedVoice,
        response_format: "mp3",
      });
      setAudioUrl(out.url);
      setNotes(`Voice: ${selectedVoice}`);
      toast.success("Audio generated");
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Audio generation failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full max-w-full">
        <StudioPageHeader icon={Music} title="Audio Studio" subtitle="Text-to-speech and cinematic sound design workspace." />
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-4 pb-6 md:gap-6 md:px-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <div>
              <p className="mb-1 text-sm font-medium">Text to convert</p>
              <p className="mb-2 text-xs text-muted-foreground">Paste your script and choose a voice profile.</p>
              <Textarea placeholder="Welcome to MediaPilot AI. Today we..." value={text} onChange={(e) => setText(e.target.value)} className="min-h-[140px] resize-none rounded-2xl border-border/70 bg-background/70" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Voice profile</p>
              <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{voices.map((voice) => <SelectItem key={voice.id} value={voice.id}>{voice.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
              Tip: add pacing words like “slowly”, “urgent”, “with dramatic pause” for stronger output quality.
            </div>
            <Button className="h-10 w-full rounded-xl gradient-primary text-white shadow-premium" onClick={() => void handleGenerate()} disabled={isLoading}>
              {isLoading ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Volume2 className="mr-1 h-4 w-4" />}
              Generate Audio
            </Button>
          </div>
          <div className="rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            {(audioUrl || notes) && (
              <div className="mb-3 flex justify-end gap-1">
                {notes ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(notes);
                      toast.success("Copied to clipboard");
                    }}
                  >
                    <Copy className="mr-1 h-4 w-4" />
                    Copy
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" onClick={() => void handleGenerate()} disabled={isLoading}>
                  <RefreshCw className="mr-1 h-4 w-4" />
                  Redo
                </Button>
              </div>
            )}
            <ScrollArea className="min-h-[420px]">
              {isLoading && !audioUrl ? (
                <div className="space-y-3 p-2">
                  <Skeleton className="h-12 w-full skeleton-shimmer rounded-xl" />
                  <Skeleton className="h-4 w-full skeleton-shimmer" />
                  <Skeleton className="h-4 w-[90%] skeleton-shimmer" />
                  <Skeleton className="h-4 w-[85%] skeleton-shimmer" />
                </div>
              ) : audioUrl ? (
                <div className="space-y-3 p-1">
                  <audio controls src={audioUrl} className="w-full" />
                  {notes ? <div className="text-xs text-muted-foreground">{notes}</div> : null}
                </div>
              ) : (
                <EmptyStateCard icon={AudioLines} title="Audio output will appear here" description="Generate your first playable voiceover clip." />
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
