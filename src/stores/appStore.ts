import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  CUSTOM_MODEL_VALUE,
  OPENROUTER_DEFAULT_CHAT_MODEL,
  OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL,
  OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL,
} from "@/lib/openRouterModels";

interface AppState {
  // Favorites
  favorites: string[];
  addFavorite: (toolId: string) => void;
  removeFavorite: (toolId: string) => void;
  isFavorite: (toolId: string) => boolean;
  
  // Recent tools
  recentTools: string[];
  addRecentTool: (toolId: string) => void;
  
  // Theme
  theme: "light" | "dark";
  toggleTheme: () => void;
  
  // Sidebar
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;

  /** OpenRouter: preset id from list, or CUSTOM_MODEL_VALUE */
  chatModelSelection: string;
  chatModelCustom: string;
  imageStudioModelSelection: string;
  imageStudioModelCustom: string;
  videoStudioModelSelection: string;
  videoStudioModelCustom: string;
  setChatModelSelection: (v: string) => void;
  setChatModelCustom: (v: string) => void;
  setImageStudioModelSelection: (v: string) => void;
  setImageStudioModelCustom: (v: string) => void;
  setVideoStudioModelSelection: (v: string) => void;
  setVideoStudioModelCustom: (v: string) => void;
  getOpenRouterChatModelId: () => string;
  getOpenRouterImageStudioModelId: () => string;
  getOpenRouterVideoStudioModelId: () => string;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Favorites
      favorites: ["ai-chat", "text-to-image", "summarize-text"],
      addFavorite: (toolId) =>
        set((state) => ({
          favorites: [...state.favorites, toolId],
        })),
      removeFavorite: (toolId) =>
        set((state) => ({
          favorites: state.favorites.filter((id) => id !== toolId),
        })),
      isFavorite: (toolId) => get().favorites.includes(toolId),
      
      // Recent tools
      recentTools: ["ai-chat", "text-to-image", "resume-builder", "code-tutor"],
      addRecentTool: (toolId) =>
        set((state) => {
          const filtered = state.recentTools.filter((id) => id !== toolId);
          return {
            recentTools: [toolId, ...filtered].slice(0, 10),
          };
        }),
      
      // Theme
      theme: "light",
      toggleTheme: () =>
        set((state) => {
          const newTheme = state.theme === "light" ? "dark" : "light";
          if (newTheme === "dark") {
            document.documentElement.classList.add("dark");
          } else {
            document.documentElement.classList.remove("dark");
          }
          return { theme: newTheme };
        }),
      
      // Sidebar
      sidebarCollapsed: false,
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

      chatModelSelection: OPENROUTER_DEFAULT_CHAT_MODEL,
      chatModelCustom: "",
      imageStudioModelSelection: OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL,
      imageStudioModelCustom: "",
      videoStudioModelSelection: OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL,
      videoStudioModelCustom: "",
      setChatModelSelection: (v) => set({ chatModelSelection: v }),
      setChatModelCustom: (v) => set({ chatModelCustom: v }),
      setImageStudioModelSelection: (v) => set({ imageStudioModelSelection: v }),
      setImageStudioModelCustom: (v) => set({ imageStudioModelCustom: v }),
      setVideoStudioModelSelection: (v) => set({ videoStudioModelSelection: v }),
      setVideoStudioModelCustom: (v) => set({ videoStudioModelCustom: v }),
      getOpenRouterChatModelId: () => {
        const s = get();
        if (s.chatModelSelection === CUSTOM_MODEL_VALUE) {
          const t = s.chatModelCustom.trim();
          return t || OPENROUTER_DEFAULT_CHAT_MODEL;
        }
        return s.chatModelSelection || OPENROUTER_DEFAULT_CHAT_MODEL;
      },
      getOpenRouterImageStudioModelId: () => {
        const s = get();
        if (s.imageStudioModelSelection === CUSTOM_MODEL_VALUE) {
          const t = s.imageStudioModelCustom.trim();
          return t || OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL;
        }
        return s.imageStudioModelSelection || OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL;
      },
      getOpenRouterVideoStudioModelId: () => {
        const s = get();
        if (s.videoStudioModelSelection === CUSTOM_MODEL_VALUE) {
          const t = s.videoStudioModelCustom.trim();
          return t || OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL;
        }
        return s.videoStudioModelSelection || OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL;
      },
    }),
    {
      name: "mediapilot-ai-storage",
      partialize: (state) => ({
        favorites: state.favorites,
        recentTools: state.recentTools,
        theme: state.theme,
        chatModelSelection: state.chatModelSelection,
        chatModelCustom: state.chatModelCustom,
        imageStudioModelSelection: state.imageStudioModelSelection,
        imageStudioModelCustom: state.imageStudioModelCustom,
        videoStudioModelSelection: state.videoStudioModelSelection,
        videoStudioModelCustom: state.videoStudioModelCustom,
      }),
    }
  )
);

// Initialize theme on load (read new key first, then legacy indigos-ai-storage)
if (typeof window !== "undefined") {
  const stored =
    localStorage.getItem("mediapilot-ai-storage") ||
    localStorage.getItem("indigos-ai-storage");
  if (stored) {
    const { state } = JSON.parse(stored);
    if (state?.theme === "dark") {
      document.documentElement.classList.add("dark");
    }
  }
}
