import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Image as ImageIcon, Images, Sparkles, Trash2, Zap, Copy, RefreshCw, Download, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadImageFromUrl } from "@/lib/downloadImage";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { StudioTabs } from "@/components/studio/StudioTabs";
import { EmptyStateCard } from "@/components/studio/EmptyStateCard";
import { OpenRouterModelPicker } from "@/components/studio/OpenRouterModelPicker";
import { useAppStore } from "@/stores/appStore";
import { chatComplete, type ChatMultimodalPart } from "@/lib/chatComplete";
import {
  CUSTOM_MODEL_VALUE,
  OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL,
  OPENROUTER_NATIVE_IMAGE_MODEL_IDS,
  OPENROUTER_NATIVE_IMAGE_MODEL_PRESETS,
  getModalitiesForNativeImageModel,
} from "@/lib/openRouterModels";

/** Client-side cap; the backend also limits embedded reference size. */
const MAX_REFERENCE_IMAGE_BYTES = 4 * 1024 * 1024;

const IMAGE_STUDIO_OPENROUTER_GROUPS = [
  { heading: "Image generation models (OpenRouter)", items: OPENROUTER_NATIVE_IMAGE_MODEL_PRESETS },
];

const imageTools = [
  { id: "text-to-image", label: "Text to Image", icon: ImageIcon },
  { id: "image-to-image", label: "Image to Image", icon: Images },
];

export default function ImageStudioScreen() {
  const [selectedTool, setSelectedTool] = useState("text-to-image");
  const [prompt, setPrompt] = useState("");
  const [referenceDataUrl, setReferenceDataUrl] = useState<string | null>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [textResult, setTextResult] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const imageStudioModelSelection = useAppStore((s) => s.imageStudioModelSelection);
  const imageStudioModelCustom = useAppStore((s) => s.imageStudioModelCustom);
  const setImageStudioModelSelection = useAppStore((s) => s.setImageStudioModelSelection);
  const setImageStudioModelCustom = useAppStore((s) => s.setImageStudioModelCustom);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toolParam = params.get("tool");
    if (toolParam && imageTools.some((t) => t.id === toolParam)) setSelectedTool(toolParam);
  }, []);

  /** Older builds allowed text-only models here; reset saved selection to a catalog image model. */
  useEffect(() => {
    const { imageStudioModelSelection: sel, setImageStudioModelSelection: setSel } = useAppStore.getState();
    if (sel !== CUSTOM_MODEL_VALUE && !OPENROUTER_NATIVE_IMAGE_MODEL_IDS.has(sel)) {
      setSel(OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL);
    }
  }, []);

  const handleReferenceFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > MAX_REFERENCE_IMAGE_BYTES) {
      toast.error("Reference image must be 4 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(dataUrl)) {
        toast.error("Use PNG, JPEG, WebP, or GIF.");
        return;
      }
      setReferenceDataUrl(dataUrl);
    };
    reader.onerror = () => toast.error("Could not read that image.");
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return toast.error("Please enter a prompt");
    if (selectedTool === "image-to-image" && !referenceDataUrl) {
      return toast.error("Choose a reference image for image-to-image.");
    }
    const model = useAppStore.getState().getOpenRouterImageStudioModelId();

    setIsLoading(true);
    setTextResult(null);
    setImageUrls([]);

    try {
      let userContent: string | ChatMultimodalPart[];
      if (selectedTool === "text-to-image") {
        userContent = `Create an image: ${prompt.trim()}`;
      } else {
        userContent = [
          {
            type: "text",
            text: `Image transformation goals (describe the result): ${prompt.trim()}`,
          },
          { type: "image_url", image_url: { url: referenceDataUrl! } },
        ];
      }
      const res = await chatComplete({
        messages: [{ role: "user", content: userContent }],
        model,
        mode: "image_studio",
        modalities: [...getModalitiesForNativeImageModel(model)],
      });
      const t = (res.content || "").trim();
      const urls = res.images.map((i) => i.url).filter(Boolean);
      setTextResult(t || null);
      setImageUrls(urls);
      if (!urls.length && !t) {
        toast.error("No image returned — try another prompt or a different image model.");
      } else {
        toast.success(urls.length ? "Image generated" : "Response ready");
      }
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Generation failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyOutput = () => {
    const parts = [textResult, ...imageUrls].filter(Boolean) as string[];
    if (!parts.length) return;
    void navigator.clipboard.writeText(parts.join("\n\n")).then(() => toast.success("Copied to clipboard"));
  };

  const runDownload = async (src: string, index = 0) => {
    try {
      await downloadImageFromUrl(src, index);
      toast.success("Image saved");
    } catch (e) {
      console.error(e);
      toast.error(
        e instanceof Error
          ? e.message
          : "Could not download — if this is a remote URL, your browser may block cross-origin saves.",
      );
    }
  };

  const hasOutput = Boolean((textResult && textResult.trim()) || imageUrls.length);
  const previewIndex = previewSrc ? imageUrls.indexOf(previewSrc) : -1;

  return (
    <AppLayout>
      <Dialog open={previewSrc !== null} onOpenChange={(open) => !open && setPreviewSrc(null)}>
        <DialogContent className="max-h-[92vh] max-w-[min(96vw,1200px)] gap-3 overflow-hidden p-4 sm:p-5">
          <DialogHeader className="sr-only">
            <DialogTitle>Generated image preview</DialogTitle>
          </DialogHeader>
          {previewSrc ? (
            <>
              <div className="flex max-h-[min(78vh,calc(100vw-2rem))] min-h-0 items-center justify-center overflow-auto bg-muted/20">
                <img
                  src={previewSrc}
                  alt=""
                  className="h-auto max-h-[min(78vh,calc(100vw-2rem))] w-full max-w-full object-contain"
                />
              </div>
              <DialogFooter className="flex flex-row flex-wrap items-center justify-center gap-2 sm:justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  className="rounded-xl"
                  onClick={() => void runDownload(previewSrc, previewIndex >= 0 ? previewIndex : 0)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <div className="flex-1 overflow-y-auto w-full max-w-full">
        <StudioPageHeader
          icon={ImageIcon}
          title="Image Studio"
          subtitle="Only OpenRouter image-output models — every run requests generated pixels."
        />
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-6 md:py-6">
          <StudioTabs
            items={imageTools}
            value={selectedTool}
            onChange={(id) => {
              setSelectedTool(id);
              if (id === "text-to-image") setReferenceDataUrl(null);
            }}
          />
        </div>

        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-4 pb-6 md:gap-6 md:px-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            <OpenRouterModelPicker
              idPrefix="image-studio"
              label="OpenRouter image model"
              fallbackModelId={OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL}
              groups={IMAGE_STUDIO_OPENROUTER_GROUPS}
              selection={imageStudioModelSelection}
              customValue={imageStudioModelCustom}
              onSelectionChange={setImageStudioModelSelection}
              onCustomValueChange={setImageStudioModelCustom}
              disabled={isLoading}
            />
            {selectedTool === "image-to-image" ? (
              <div className="space-y-2">
                <div>
                  <p className="mb-1 text-sm font-medium">Reference image</p>
                  <p className="mb-2 text-xs text-muted-foreground">
                    PNG, JPEG, WebP, or GIF — up to 4 MB (smaller is faster).
                  </p>
                  <input
                    ref={referenceInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                    className="sr-only"
                    onChange={handleReferenceFile}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      disabled={isLoading}
                      onClick={() => referenceInputRef.current?.click()}
                    >
                      <Upload className="mr-1 h-4 w-4" />
                      Choose image
                    </Button>
                    {referenceDataUrl ? (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-xl text-destructive"
                          disabled={isLoading}
                          onClick={() => setReferenceDataUrl(null)}
                        >
                          Remove
                        </Button>
                        <img
                          src={referenceDataUrl}
                          alt=""
                          className="h-16 max-w-[120px] rounded-lg border border-border/70 bg-muted/20 object-contain"
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
            <div>
              <p className="mb-1 text-sm font-medium">
                {selectedTool === "image-to-image" ? "Transformation prompt" : "Image prompt"}
              </p>
              <p className="mb-2 text-xs text-muted-foreground">
                {selectedTool === "image-to-image"
                  ? "Describe the result — style, edits, composition, or what to keep vs change."
                  : "Describe what you want with tone, style, subject, and context."}
              </p>
              <Textarea
                placeholder={
                  selectedTool === "image-to-image"
                    ? "Turn this into watercolor, widen the crop, warmer light…"
                    : "Cinematic portrait of a futuristic architect..."
                }
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="min-h-[120px] resize-none rounded-2xl border-border/70 bg-background/70"
              />
            </div>
            <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
              The list only includes models whose <strong className="text-foreground">output modality is image</strong> on OpenRouter.{" "}
              <strong className="text-foreground">Image-to-image</strong> sends your reference pixels upstream — choose a model that accepts{" "}
              <strong className="text-foreground">image input</strong>, or the request may fail.{" "}
              <strong className="text-foreground">Custom</strong> must be another image-capable id from the{" "}
              <a
                className="font-medium text-primary underline-offset-2 hover:underline"
                href="https://openrouter.ai/models?output_modalities=image"
                target="_blank"
                rel="noopener noreferrer"
              >
                image models catalog
              </a>
              .
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="h-10 rounded-xl text-destructive hover:text-destructive sm:w-auto"
                onClick={() => {
                  setPrompt("");
                  setReferenceDataUrl(null);
                  setTextResult(null);
                  setImageUrls([]);
                }}
              >
                <Trash2 className="mr-1 h-4 w-4" /> Clear
              </Button>
              <Button
                className="h-10 flex-1 rounded-xl gradient-primary text-white shadow-premium"
                onClick={() => void handleGenerate()}
                disabled={isLoading}
              >
                {isLoading ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}
                Generate Image
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card/80 p-4 md:p-5">
            {hasOutput ? (
              <div className="mb-3 flex justify-end gap-1">
                {imageUrls.length === 1 ? (
                  <Button variant="ghost" size="sm" onClick={() => void runDownload(imageUrls[0], 0)}>
                    <Download className="mr-1 h-4 w-4" />
                    Download
                  </Button>
                ) : null}
                <Button variant="ghost" size="sm" onClick={copyOutput}>
                  <Copy className="mr-1 h-4 w-4" />
                  Copy
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void handleGenerate()} disabled={isLoading}>
                  <RefreshCw className="mr-1 h-4 w-4" />
                  Redo
                </Button>
              </div>
            ) : null}
            <ScrollArea className="min-h-[420px]">
              {isLoading && !hasOutput ? (
                <div className="space-y-3 p-2">
                  <Skeleton className="h-40 w-full skeleton-shimmer rounded-2xl" />
                  <Skeleton className="h-4 w-full skeleton-shimmer" />
                  <Skeleton className="h-4 w-[90%] skeleton-shimmer" />
                  <Skeleton className="h-4 w-[85%] skeleton-shimmer" />
                </div>
              ) : hasOutput ? (
                <div className="space-y-4 pb-4">
                  {imageUrls.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {imageUrls.map((src, i) => (
                        <div
                          key={`${i}-${src.slice(0, 48)}`}
                          className="group relative overflow-hidden rounded-2xl border border-border/70 bg-muted/20 shadow-premium"
                        >
                          {/* next/image + data: URLs avoided for dev stability; OpenRouter returns data URLs */}
                          <button
                            type="button"
                            className="block w-full cursor-zoom-in outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => setPreviewSrc(src)}
                            aria-label="Open image larger"
                          >
                            <img
                              src={src}
                              alt=""
                              className="h-auto max-h-[min(70vh,480px)] w-full object-contain"
                            />
                          </button>
                          <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            className="absolute bottom-2 right-2 h-9 w-9 rounded-xl bg-background/90 shadow-md backdrop-blur-sm hover:bg-background"
                            aria-label="Download image"
                            onClick={() => void runDownload(src, i)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {textResult?.trim() ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">{textResult}</div>
                  ) : null}
                </div>
              ) : (
                <EmptyStateCard
                  icon={Zap}
                  title="Generated images appear here"
                  description={
                    selectedTool === "image-to-image"
                      ? "Add a reference image, describe the transformation, and generate."
                      : "Pick an image model, describe your scene, and generate."
                  }
                />
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
