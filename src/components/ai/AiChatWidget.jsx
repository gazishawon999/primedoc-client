"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircleHeart, X } from "lucide-react";
import AiChatPanel from "./AiChatPanel";
import { cn } from "@/lib/utils";

// One global floating chat instance, mounted once in the root layout.
// The provider lives above Navbar/main/Footer so both the navbar link
// and the launcher open the SAME panel and transcript; state survives
// soft navigation and resets on full reload (by design — temporary
// chat, never persisted). The dedicated /ai-assistant page renders its
// own panel instead, so the widget hides itself there to avoid two
// visible chats.
const AiChatContext = createContext({
  isOpen: false,
  openChat: () => {},
  closeChat: () => {},
  toggleChat: () => {},
});

export function useAiChat() {
  return useContext(AiChatContext);
}

export function AiChatProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const isAssistantPage = pathname === "/ai-assistant";

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen((value) => !value), []);

  // Visibility is derived, not synced: on the full-page route the widget
  // renders nothing (the page has its own chat), while the underlying
  // open state is preserved for when the user navigates away again.
  const value = useMemo(
    () => ({ isOpen: isOpen && !isAssistantPage, openChat, closeChat, toggleChat }),
    [isOpen, isAssistantPage, openChat, closeChat, toggleChat],
  );

  return (
    <AiChatContext.Provider value={value}>
      {children}
      {!isAssistantPage ? (
        <>
          {!isOpen ? (
            <button
              type="button"
              onClick={openChat}
              aria-expanded={false}
              aria-label="Open AI health assistant"
              className="fixed top-1/2 right-4 z-40 flex size-14 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <MessageCircleHeart className="size-6" aria-hidden="true" />
            </button>
          ) : null}

          {isOpen ? (
            <section
              aria-label="AI health assistant chat"
              className={cn(
                "fixed inset-x-2 top-2 z-[60] flex h-[calc(100dvh_-_1rem)] min-h-0 flex-col overflow-hidden rounded-3xl border bg-background pb-[env(safe-area-inset-bottom)] shadow-2xl",
                "sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(820px,calc(100dvh_-_2rem))] sm:w-[560px] sm:max-w-[calc(100vw_-_2rem)]",
              )}
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <MessageCircleHeart className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">AI Health Assistant</h2>
                    <p className="truncate text-xs text-muted-foreground">
                      Symptoms → guidance · not a diagnosis
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeChat}
                  aria-label="Close AI assistant"
                  title="Close AI assistant"
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden px-3 pt-2 pb-3 sm:px-4 sm:pt-3 sm:pb-4">
                <AiChatPanel compact />
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </AiChatContext.Provider>
  );
}
