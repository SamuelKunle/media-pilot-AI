import { useEffect, useMemo, useRef, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Video, Sparkles, Trash2, RefreshCw, Film } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { EmptyStateCard } from "@/components/studio/EmptyStateCard";
import { OpenRouterModelPicker } from "@/components/studio/OpenRouterModelPicker";
import { useAppStore } from "@/stores/appStore";
import { pollVideoJob, sleep, startVideoJob, videoPlaybackUrl } from "@/lib/videoGeneration";
import {
  coerceVideoDurationToAllowed,
  CUSTOM_MODEL_VALUE,
  getSupportedVideoDurationsForModelId,
  OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL,
  OPENROUTER_NATIVE_VIDEO_MODEL_IDS,
  OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS,
  pickPreferredVideoDuration,
} from "@/lib/openRouterModels";

const VIDEO_STUDIO_GROUPS = [{ heading: "Video generation models (OpenRouter)", items: OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS }];

const aspectRatios = [{ value: "16:9", label: "16:9 Landscape" }, { value: "9:16", label: "9:16 Portrait" }, { value: "1:1", label: "1:1 Square" }];
const resolutions = [{ value: "720p", label: "720p" }, { value: "1080p", label: "1080p" }];

const POLL_MS = 12_000;
const MAX_POLL_MS = 25 * 60 * 1000;

export default function VideoStudioScreen() {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(() =>
    String(pickPreferredVideoDuration(getSupportedVideoDurationsForModelId(OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL))),
  );
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [isGenerating, setIsGenerating] = useState(false);
  const [pollLabel, setPollLabel] = useState<string>("");
  const [playableJobId, setPlayableJobId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const videoStudioModelSelection = useAppStore((s) => s.videoStudioModelSelection);
  const videoStudioModelCustom = useAppStore((s) => s.videoStudioModelCustom);
  const setVideoStudioModelSelection = useAppStore((s) => s.setVideoStudioModelSelection);
  const setVideoStudioModelCustom = useAppStore((s) => s.setVideoStudioModelCustom);

  const resolvedVideoModelId = useAppStore((s) => s.getOpenRouterVideoStudioModelId());

  const allowedDurations = useMemo(
    () => getSupportedVideoDurationsForModelId(resolvedVideoModelId),
    [resolvedVideoModelId],
  );

  useEffect(() => {
    const parsed = Number.parseInt(duration, 10);
    const next = coerceVideoDurationToAllowed(parsed, allowedDurations);
    const nextStr = String(next);
    if (nextStr !== duration) setDuration(nextStr);
  }, [allowedDurations, duration]);

  /** Reset persisted model if older builds chose a chat-only preset. */
  useEffect(() => {
    const { videoStudioModelSelection: sel, setVideoStudioModelSelection: setSel } = useAppStore.getState();
    if (sel !== CUSTOM_MODEL_VALUE && !OPENROUTER_NATIVE_VIDEO_MODEL_IDS.has(sel)) {
      setSel(OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL);
    }
  }, []);

  const cancelInFlight = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  const handleGenerateVideo = async () => {
    if (!prompt.trim()) return toast.error("Describe the video you want");
    cancelInFlight();
    const ac = new AbortController();
    abortRef.current = ac;
    const model = useAppStore.getState().getOpenRouterVideoStudioModelId();

    setPlayableJobId(null);
    setIsGenerating(true);
    setPollLabel("Starting…");

    const startedAt = Date.now();

    try {
      const started = await startVideoJob({
        model,
        prompt: prompt.trim(),
        duration: Number.parseInt(duration, 10),
        aspect_ratio: aspectRatio,
        resolution,
        generate_audio: true,
      });
      const jobId = started.id;
      setPollLabel("Queued…");

      let polledOnce = false;
      while (!ac.signal.aborted) {
        if (Date.now() - startedAt > MAX_POLL_MS) {
          throw new Error("Timed out waiting for video. Try again later or pick a lighter model/resolution.");
        }
        if (polledOnce) {
          await sleep(POLL_MS, ac.signal);
        }
        polledOnce = true;

        const data = await pollVideoJob(jobId);
        const rawStatus = data.status;
        const st = typeof rawStatus === "string" ? rawStatus : String(rawStatus ?? "");
        setPollLabel(`Status: ${st || "processing"}`);

        if (st === "completed") {
          setPlayableJobId(jobId);
          toast.success("Video ready — playback below.");
          break;
        }
        if (st === "failed" || st === "cancelled" || st === "expired") {
          const errRaw = data.error;
          let msg =
            typeof errRaw === "string"
              ? errRaw
              : errRaw != null && typeof errRaw === "object" && "message" in errRaw
                ? String((errRaw as { message?: unknown }).message ?? st)
                : st;
          throw new Error(typeof msg === "string" ? msg : st);
        }
      }
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      if (name === "AbortError") return;
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Video generation failed.");
    } finally {
      if (abortRef.current === ac) abortRef.current = null;
      setIsGenerating(false);
      setPollLabel("");
    }
  };

  useEffect(() => () => cancelInFlight(), []);

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto w-full max-w-full">
        <StudioPageHeader
          icon={Video}
          title="Video Studio"
          subtitle="Native text-to-video via OpenRouter (async jobs). Playback streams from our API."
        />
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-4 py-5 md:gap-6 md:px-6 md:py-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <OpenRouterModelPicker
              idPrefix="video-studio"
              label="OpenRouter video model"
              fallbackModelId={OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL}
              groups={VIDEO_STUDIO_GROUPS}
              selection={videoStudioModelSelection}
              customValue={videoStudioModelCustom}
              onSelectionChange={setVideoStudioModelSelection}
              onCustomValueChange={setVideoStudioModelCustom}
              disabled={isGenerating}
            />

            <div>
              <p className="mb-1 text-sm font-medium">Video prompt</p>
              <p className="mb-2 text-xs text-muted-foreground">Motion, framing, pacing, mood, palette — specificity helps.</p>
              <Textarea
                placeholder="Neon-lit rainy alley chase, handheld steady-cam…"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
                className="min-h-[140px] resize-none rounded-2xl border-border/70 bg-background/70"
              />
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">Duration (seconds)</p>
              <p className="mb-2 text-[11px] leading-snug text-muted-foreground">
                Options match each model&apos;s supported seconds on OpenRouter. Custom model IDs use every duration from our presets
                combined; the upstream API may still reject some.
              </p>
              <Select value={duration} onValueChange={setDuration} disabled={isGenerating}>
                <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {allowedDurations.map((sec) => (
                    <SelectItem key={sec} value={String(sec)}>
                      {sec} sec
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">Aspect ratio</p>
                <Select value={aspectRatio} onValueChange={setAspectRatio} disabled={isGenerating}>
                  <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {aspectRatios.map((ar) => (
                      <SelectItem key={ar.value} value={ar.value}>
                        {ar.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">Resolution</p>
                <Select value={resolution} onValueChange={setResolution} disabled={isGenerating}>
                  <SelectTrigger className="h-11 rounded-xl border-border/70 bg-background/70 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {resolutions.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-10 rounded-xl text-destructive hover:text-destructive sm:w-auto"
                type="button"
                disabled={isGenerating}
                onClick={() => {
                  cancelInFlight();
                  setPrompt("");
                  setPlayableJobId(null);
                }}
              >
                <Trash2 className="mr-1 h-4 w-4" />
                Clear
              </Button>
              <Button
                className="h-10 flex-1 rounded-xl gradient-primary text-white shadow-premium"
                type="button"
                disabled={isGenerating || !prompt.trim()}
                onClick={() => void handleGenerateVideo()}
              >
                {isGenerating ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
                Generate video
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <ScrollArea className="min-h-[420px]">
              {isGenerating ? (
                <div className="space-y-3 p-1">
                  {pollLabel ? <p className="text-xs text-muted-foreground">{pollLabel}</p> : null}
                  <Skeleton className="aspect-video w-full skeleton-shimmer rounded-2xl" />
                  <Skeleton className="h-4 w-3/4 skeleton-shimmer" />
                  <Skeleton className="h-4 w-2/3 skeleton-shimmer" />
                </div>
              ) : playableJobId ? (
                <div className="space-y-3">
                  <video
                    key={playableJobId}
                    controls
                    playsInline
                    muted={false}
                    className="w-full rounded-2xl border border-border/70 bg-black/90 shadow-premium"
                  >
                    <source src={videoPlaybackUrl(playableJobId)} type="video/mp4" />
                  </video>
                  <p className="text-xs text-muted-foreground">If playback fails, regenerate — some providers return non-MP4 containers.</p>
                </div>
              ) : (
                <EmptyStateCard
                  icon={Film}
                  title="Generated video will appear here"
                  description="Describe your scene and press Generate video. This produces real clips via OpenRouter, not storyboard text."
                />
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
