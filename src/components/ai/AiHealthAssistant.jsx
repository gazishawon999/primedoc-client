"use client";

import Reveal from "@/components/shared/Reveal";
import AiChatPanel from "./AiChatPanel";

// Full-page AI assistant surface. The chat core lives in AiChatPanel so
// the floating widget (AiChatWidget) and this page share identical
// behavior; this wrapper only adds the page heading.
export default function AiHealthAssistant() {
  return (
    <div className="mx-auto max-w-3xl">
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          AI Health Assistant
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">How are you feeling today?</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Describe your symptoms in your own words to get general health
          information and a suggested department to explore.
        </p>
      </Reveal>

      <div className="mt-6">
        <AiChatPanel />
      </div>
    </div>
  );
}
