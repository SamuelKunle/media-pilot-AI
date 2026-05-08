import { useState } from "react";
import { streamChat } from "@/lib/streaming";
import { toast } from "sonner";
import { useAppStore } from "@/stores/appStore";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
const CHAT_URL = `${API_BASE_URL}/chat/stream`;

interface UseAIGenerateOptions {
  toolSlug: string;
  toolName: string;
  category?: string;
  /** Matches FastAPI ChatRequest.mode — image specialist prompt for Image Studio only */
  streamMode?: "chat" | "image_studio";
}

export function useAIGenerate(options: UseAIGenerateOptions) {
  const streamMode = options.streamMode ?? "chat";
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const generate = async (prompt: string) => {
    if (!prompt.trim()) {
      toast.error("Please provide input");
      return;
    }

    setIsLoading(true);
    setResult(null);
    let resultSoFar = "";

    try {
      const model =
        streamMode === "image_studio"
          ? useAppStore.getState().getOpenRouterImageStudioModelId()
          : useAppStore.getState().getOpenRouterChatModelId();
      await streamChat({
        url: CHAT_URL,
        body: {
          messages: [{ role: "user", content: prompt }],
          model,
          mode: streamMode,
        },
        onDelta: (chunk) => {
          resultSoFar += chunk;
          setResult(resultSoFar);
        },
        onDone: () => {
          setIsLoading(false);
          toast.success("Generation complete!");
        },
        onError: (error) => {
          toast.error(error);
          setIsLoading(false);
        },
      });
    } catch (e) {
      console.error(e);
      toast.error("Generation failed. Please try again.");
      setIsLoading(false);
    }
  };

  return { generate, isLoading, result, setResult };
}
