import { useState, useRef, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { streamChat } from "@/lib/streaming";
import { Send, Copy, Plus, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LogoIcon } from "@/components/Logo";
import { Skeleton } from "@/components/ui/skeleton";
import { StudioPageHeader } from "@/components/studio/StudioPageHeader";
import { OpenRouterModelPicker } from "@/components/studio/OpenRouterModelPicker";
import { useAppStore } from "@/stores/appStore";
import {
  OPENROUTER_CHAT_MODEL_PRESETS,
  OPENROUTER_DEFAULT_CHAT_MODEL,
} from "@/lib/openRouterModels";

const CHAT_OPENROUTER_GROUPS = [
  { heading: "Text & multimodal chat", items: OPENROUTER_CHAT_MODEL_PRESETS },
];

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const suggestions = [
  "Write a product launch campaign",
  "Create a video script for Instagram",
  "Generate image prompt ideas",
  "Summarize this document",
  "Plan a content calendar",
];

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
const CHAT_URL = `${API_BASE_URL}/chat/stream`;

export default function ChatScreen() {
  const chatModelSelection = useAppStore((s) => s.chatModelSelection);
  const chatModelCustom = useAppStore((s) => s.chatModelCustom);
  const setChatModelSelection = useAppStore((s) => s.setChatModelSelection);
  const setChatModelCustom = useAppStore((s) => s.setChatModelCustom);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage: Message = { id: Date.now().toString(), role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    let assistantSoFar = "";
    const allMessages = [...messages, userMessage];
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { id: (Date.now() + 1).toString(), role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      const model = useAppStore.getState().getOpenRouterChatModelId();
      await streamChat({
        url: CHAT_URL,
        body: {
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          model,
          mode: "chat",
        },
        onDelta: upsertAssistant,
        onDone: () => setIsLoading(false),
        onError: (error) => {
          toast.error(error);
          setIsLoading(false);
        },
      });
    } catch (e) {
      console.error(e);
      toast.error("Failed to send message");
      setIsLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-full">
        <StudioPageHeader
          icon={MessageSquare}
          title="AI Chat"
          subtitle="Start creating with your AI studio assistant"
          action={
            <Button variant="outline" size="sm" onClick={() => { setMessages([]); setInput(""); }} className="h-8 rounded-xl border-border/60 text-xs">
              <Plus className="mr-1 h-3.5 w-3.5" /> New Chat
            </Button>
          }
        />

        <div className="border-b border-border/50 bg-card/40 px-3 py-3 backdrop-blur sm:px-4 md:px-6">
          <div className="mx-auto max-w-3xl">
            <OpenRouterModelPicker
              idPrefix="chat"
              label="OpenRouter model (Chat)"
              fallbackModelId={OPENROUTER_DEFAULT_CHAT_MODEL}
              groups={CHAT_OPENROUTER_GROUPS}
              selection={chatModelSelection}
              customValue={chatModelCustom}
              onSelectionChange={setChatModelSelection}
              onCustomValueChange={setChatModelCustom}
              disabled={isLoading}
            />
          </div>
        </div>

        <ScrollArea className="flex-1 p-3 sm:p-4 md:p-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-4xl flex-col items-center justify-center py-10 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl gradient-primary shadow-premium">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-2xl font-semibold">Start creating with your AI studio</h2>
              <p className="mb-6 mt-2 max-w-xl text-sm text-muted-foreground">Ask for ideas, scripts, captions, plans, code, research, or creative direction.</p>
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => setInput(s)}
                    className="rounded-2xl border border-border/70 bg-card/80 px-4 py-3 text-left text-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-premium"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
              {messages.map((message) => (
                <div key={message.id} className={cn("flex gap-3", message.role === "user" && "justify-end")}>
                  {message.role === "assistant" && <LogoIcon size="sm" />}
                  <div className={cn("max-w-[90%] rounded-2xl border p-3 sm:max-w-[82%] sm:p-4", message.role === "user" ? "border-primary/40 bg-primary text-primary-foreground" : "border-border/70 bg-card/80")}>
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    {message.role === "assistant" && <div className="flex items-center gap-1 mt-3 pt-2 border-t border-border/50"><Button variant="ghost" size="sm" className="h-7" onClick={() => { navigator.clipboard.writeText(message.content); toast.success("Copied to clipboard"); }}><Copy className="w-3 h-3 mr-1" /> Copy</Button></div>}
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role !== "assistant" && <div className="flex gap-3"><LogoIcon size="sm" className="animate-pulse" /><div className="bg-muted rounded-2xl p-4 space-y-2"><Skeleton className="h-4 w-48 skeleton-shimmer" /><Skeleton className="h-4 w-64 skeleton-shimmer" /><Skeleton className="h-4 w-40 skeleton-shimmer" /></div></div>}
              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        <div className="border-t border-border/60 bg-card/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] backdrop-blur sm:p-4 md:p-5">
          <div className="relative mx-auto max-w-3xl rounded-2xl border border-border/70 bg-background/80 p-2 shadow-premium">
            <Textarea placeholder="Ask anything about media ideas, scripts, captions, strategy, or research..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSend())} className="min-h-[74px] border-0 bg-transparent pr-24 resize-none focus-visible:ring-0" rows={2} />
            <div className="absolute right-3 bottom-3 flex items-center gap-1">
              <Button size="icon" className="h-10 w-10 rounded-xl gradient-primary shadow-premium" onClick={handleSend} disabled={!input.trim() || isLoading}><Send className="h-4 w-4 text-white" /></Button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
