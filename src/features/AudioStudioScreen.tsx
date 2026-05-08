import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAIGenerate } from "@/hooks/useAIGenerate";
import { toast } from "sonner";
import { Music, Volume2, Sparkles, Copy, RefreshCw, AudioLines } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { StudioTabs } from "@/components/studio/StudioTabs";
import { EmptyStateCard } from "@/components/studio/EmptyStateCard";

const audioModes = [{ id: "tts", label: "Text to Speech", icon: Volume2 }, { id: "sfx", label: "Sound Effects", icon: Sparkles }];
const voices = [{ id: "maya", name: "Maya" }, { id: "arjun", name: "Arjun" }, { id: "serene", name: "Serene" }, { id: "bernard", name: "Bernard" }, { id: "billy", name: "Billy" }, { id: "mark", name: "Mark" }, { id: "clint", name: "Clint" }, { id: "mabel", name: "Mabel" }];

export default function AudioStudioScreen() {
  const [selectedMode, setSelectedMode] = useState("tts");
  const [text, setText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("bernard");
  const { generate, isLoading, result } = useAIGenerate({ toolSlug: selectedMode === "tts" ? "text-to-speech" : "sound-effects", toolName: selectedMode === "tts" ? "Text to Speech" : "Sound Effects", category: "audio" });

  const handleGenerate = async () => {
    if (!text.trim()) return toast.error("Please enter some text");
    const prompt = selectedMode === "tts" ? `Analyze and optimize this text for text-to-speech conversion with voice "${selectedVoice}":\n\n"${text}"\n\nProvide:\n1. Optimized version with proper punctuation and pacing\n2. Pronunciation notes for difficult words\n3. Suggested SSML markup for emphasis and pauses\n4. Estimated duration and pacing analysis\n5. Voice direction notes (tone, emotion, speed)` : `Create a detailed sound design specification for:\n"${text}"\n\nProvide:\n1. Detailed audio description (layers, textures)\n2. Technical parameters (frequency range, duration, BPM)\n3. Mixing suggestions (volume, panning, effects)\n4. Variations and alternatives\n5. Best use cases and contexts`;
    await generate(prompt);
  };

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full max-w-full">
        <StudioPageHeader icon={Music} title="Audio Studio" subtitle="Text-to-speech and cinematic sound design workspace." />
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-6 md:py-6">
          <StudioTabs items={audioModes} value={selectedMode} onChange={setSelectedMode} />
        </div>
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-4 pb-6 md:gap-6 md:px-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <div>
              <p className="mb-1 text-sm font-medium">{selectedMode === "tts" ? "Text to convert" : "Sound design prompt"}</p>
              <p className="mb-2 text-xs text-muted-foreground">{selectedMode === "tts" ? "Paste your script and choose a voice profile." : "Describe ambience, texture, and timing for the sound effect."}</p>
              <Textarea placeholder={selectedMode === "tts" ? "Welcome to MediaPilot AI. Today we..." : "A short, tense whoosh followed by metallic impact..."} value={text} onChange={(e) => setText(e.target.value)} className="min-h-[140px] resize-none rounded-2xl border-border/70 bg-background/70" />
            </div>
            {selectedMode === "tts" && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">Voice profile</p>
                <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                  <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{voices.map((voice) => <SelectItem key={voice.id} value={voice.id}>{voice.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
              Tip: add pacing words like “slowly”, “urgent”, “with dramatic pause” for stronger output quality.
            </div>
            <Button className="h-10 w-full rounded-xl gradient-primary text-white shadow-premium" onClick={handleGenerate} disabled={isLoading}>
              {isLoading ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Volume2 className="mr-1 h-4 w-4" />}
              Generate Audio Script
            </Button>
          </div>
          <div className="rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            {result && <div className="mb-3 flex justify-end gap-1"><Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(result); toast.success("Copied to clipboard"); }}><Copy className="mr-1 h-4 w-4" />Copy</Button><Button variant="ghost" size="sm" onClick={handleGenerate}><RefreshCw className="mr-1 h-4 w-4" />Redo</Button></div>}
            <ScrollArea className="min-h-[420px]">
              {isLoading && !result ? (
                <div className="space-y-3 p-2">
                  <Skeleton className="h-4 w-full skeleton-shimmer" />
                  <Skeleton className="h-4 w-[90%] skeleton-shimmer" />
                  <Skeleton className="h-4 w-[85%] skeleton-shimmer" />
                </div>
              ) : result ? (
                <div className="whitespace-pre-wrap text-sm leading-relaxed">{result}</div>
              ) : (
                <EmptyStateCard icon={AudioLines} title="Audio output will appear here" description="Generate your first voiceover or sound design blueprint." />
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
