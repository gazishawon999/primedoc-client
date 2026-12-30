"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  HeartPulse,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { useAiHealthAssistant } from "@/hooks/useAiAssistant";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Mirrors the backend disclaimer constant (aiHealthAssistant.service.js)
// and message limit (validators/aiAssistant.js). Kept as UI copy here;
// the backend appends its own disclaimer to every response, which is
// rendered under each assistant reply.
const DISCLAIMER =
  "This AI assistant provides general health information only and cannot diagnose or replace professional medical advice. If your symptoms are severe, worsening, or you are unsure, please consult a qualified healthcare professional.";

const MAX_MESSAGE_LENGTH = 1000;

function describeError(error) {
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.message;

  if (status === 401) {
    return "Your session has expired. Please sign in again and retry.";
  }
  if (status === 403) {
    return serverMessage || "Only patient accounts can use the AI health assistant.";
  }
  if (status === 429) {
    const retryAfter = error?.response?.headers?.["retry-after"];
    return retryAfter
      ? `You are sending messages too quickly. Please wait ${retryAfter} seconds and try again.`
      : "You are sending messages too quickly. Please wait a minute and try again.";
  }
  if (status === 503) {
    return "The AI assistant is not configured right now. Please try again later.";
  }
  if (status === 502) {
    return "The AI assistant is currently unavailable. Please try again in a moment.";
  }
  if (status === 400) {
    return serverMessage || "Please check your message and try again.";
  }
  if (!error?.response) {
    return "Network error — please check your connection and try again.";
  }
  return serverMessage || "Could not send your message. Please try again.";
}

function DepartmentSuggestion({ department }) {
  return (
    <div className="mt-3 rounded-xl border bg-background/60 px-4 py-3">
      <p className="font-medium">Suggested department: {department.name}</p>
      <Link
        href={`/doctors?department=${encodeURIComponent(department.slug)}`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-2")}
      >
        View {department.name} doctors
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function AssistantMessage({ message }) {
  const isEmergency = message.urgency === "emergency";
  return (
    <div className="flex justify-start">
      <div
        className={cn(
          "max-w-[88%] rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed sm:max-w-[78%]",
          isEmergency
            ? "border border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100"
            : "bg-muted text-foreground",
        )}
      >
        {isEmergency ? (
          <p className="mb-2 flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
            Possible emergency — seek urgent care now
          </p>
        ) : null}
        {/* Assistant text is rendered as plain text only — never HTML. */}
        <p className="whitespace-pre-line">{message.text}</p>
        {!isEmergency && message.suggestedDepartment ? (
          <DepartmentSuggestion department={message.suggestedDepartment} />
        ) : null}
        {message.disclaimer ? (
          <p className="mt-3 border-t border-current/10 pt-2 text-xs opacity-80">
            {message.disclaimer}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default function AiHealthAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [errorMessage, setErrorMessage] = useState(null);
  // Text of the most recent failed send, so retrying it (via the Retry
  // button or pressing Send with the preserved text) resends without
  // appending a duplicate user bubble. Cleared on success.
  const [failedMessage, setFailedMessage] = useState(null);
  const scrollRef = useRef(null);
  const askAssistant = useAiHealthAssistant();

  const isPending = askAssistant.isPending;
  const trimmedInput = input.trim();
  const canSend = !isPending && trimmedInput.length >= 1 && trimmedInput.length <= MAX_MESSAGE_LENGTH;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, isPending]);

  const sendMessage = async (message, { appendUser }) => {
    setErrorMessage(null);
    if (appendUser) {
      setMessages((previous) => [...previous, { role: "user", text: message }]);
    }
    try {
      const payload = await askAssistant.mutateAsync(message);
      const reply = payload?.data;
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: reply?.reply || "I could not generate a response. Please try again.",
          urgency: reply?.urgency || "routine",
          suggestedDepartment: reply?.suggestedDepartment ?? null,
          disclaimer: reply?.disclaimer || null,
        },
      ]);
      setInput("");
      setFailedMessage(null);
    } catch (error) {
      const friendly = describeError(error);
      setErrorMessage(friendly);
      toast.error(friendly);
      // The user bubble (already appended) stays exactly once; remember
      // the failed text so retry resends it without duplicating the
      // bubble, and the composer text is preserved for editing.
      setFailedMessage(message);
    }
  };

  const handleSend = async () => {
    if (!canSend) return;
    // Re-sending the preserved failed text is a retry, not a new message.
    const isRetry = failedMessage !== null && trimmedInput === failedMessage;
    await sendMessage(trimmedInput, { appendUser: !isRetry });
  };

  const handleRetry = async () => {
    if (isPending || !failedMessage) return;
    await sendMessage(failedMessage, { appendUser: false });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-semibold tracking-widest text-primary uppercase">
        AI Health Assistant
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">How are you feeling today?</h1>
      <p className="mt-2 text-base text-muted-foreground">
        Describe your symptoms in your own words to get general health
        information and a suggested department to explore.
      </p>

      <div
        role="note"
        className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
      >
        <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>{DISCLAIMER}</p>
      </div>

      <div
        ref={scrollRef}
        className="mt-6 max-h-[52vh] min-h-64 space-y-4 overflow-y-auto rounded-3xl border bg-card p-4 sm:p-6"
        aria-live="polite"
      >
        {messages.length === 0 && !isPending ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
              <HeartPulse className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-4 font-semibold">Start by describing your symptoms</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              For example, where it hurts, when it started, and anything that
              makes it better or worse. Please don&apos;t include personal
              identifiers like your name, address, or ID numbers.
            </p>
          </div>
        ) : (
          <>
            {messages.map((message, index) =>
              message.role === "user" ? (
                <div key={index} className="flex justify-end">
                  <p className="max-w-[88%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-primary-foreground sm:max-w-[78%]">
                    {message.text}
                  </p>
                </div>
              ) : (
                <AssistantMessage key={index} message={message} />
              ),
            )}
            {isPending ? (
              <div className="flex justify-start" aria-busy="true">
                <p className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Thinking…
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm"
        >
          <p className="text-destructive">{errorMessage}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending || !failedMessage}
            onClick={handleRetry}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : null}

      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <Label htmlFor="ai-message" className="sr-only">
          Describe your symptoms
        </Label>
        <Textarea
          id="ai-message"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder="Describe your symptoms…"
          rows={3}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isPending}
          aria-describedby="ai-message-meta"
        />
        <div id="ai-message-meta" className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {trimmedInput.length}/{MAX_MESSAGE_LENGTH} characters · Enter to send · Shift+Enter
            for a new line
          </p>
          <Button type="submit" disabled={!canSend}>
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
            Send
          </Button>
        </div>
      </form>

      {messages.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed bg-muted/40 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          Privacy: Symptom messages are sent to Google Gemini API for
          processing. PrimeDoc does not persist chat history. This
          conversation exists only on this page while you use it.
        </p>
      ) : null}
    </div>
  );
}
