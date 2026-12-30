"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { useAiHealthAssistant } from "@/hooks/useAiAssistant";
import { formatBDTFee, formatDepartmentName, formatSlotDate, formatSlotTime } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Shared chat core for the /ai-assistant page and the global floating
// widget. The transcript lives only in this component's state — it is
// never persisted (no storage, no DB) and resets on full page reload;
// inside the widget it survives soft navigation because the layout
// mounts the widget once. Assistant text is rendered as plain text only.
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
    return serverMessage || "Only guests and patient accounts can use the AI health assistant.";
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

function DoctorSuggestionCard({ doctor }) {
  return (
    <Link
      href={`/doctors/${doctor.id}`}
      className="mt-3 block min-w-0 rounded-xl border bg-background/60 px-4 py-3 break-words transition-colors hover:border-primary/40 [overflow-wrap:anywhere]"
    >
      <p className="font-medium">{doctor.name || "Doctor"}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {[doctor.specialization, doctor.department ? formatDepartmentName(doctor.department) : null]
          .filter(Boolean)
          .join(" · ")}
        {typeof doctor.consultationFee === "number"
          ? ` · ${formatBDTFee(doctor.consultationFee)}`
          : ""}
      </p>
      <p className="mt-1.5 text-xs font-medium text-primary">
        {doctor.nextSlot
          ? `Next available: ${formatSlotDate(doctor.nextSlot.date)} · ${formatSlotTime(doctor.nextSlot.startTime)}–${formatSlotTime(doctor.nextSlot.endTime)} (${doctor.nextSlot.mode === "online" ? "Online" : "In-person"})`
          : "No slot currently available"}
      </p>
      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
        View profile and book
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}

function DepartmentSuggestion({ department }) {
  return (
    <div className="mt-3 min-w-0 rounded-xl border bg-background/60 px-4 py-3 break-words [overflow-wrap:anywhere]">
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
  const doctors = !isEmergency && Array.isArray(message.suggestedDoctors)
    ? message.suggestedDoctors
    : [];
  return (
    <div className="flex min-w-0 justify-start">
      <div
        className={cn(
          "min-w-0 max-w-[88%] rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed break-words [overflow-wrap:anywhere] sm:max-w-[78%]",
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
        {doctors.length ? (
          <div className="space-y-2">
            {doctors.map((doctor) => (
              <DoctorSuggestionCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        ) : !isEmergency && message.suggestedDepartment ? (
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

export default function AiChatPanel({ compact = false }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [errorMessage, setErrorMessage] = useState(null);
  const [failedMessage, setFailedMessage] = useState(null);
  const scrollRef = useRef(null);
  const askAssistant = useAiHealthAssistant();

  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionRole = session?.user?.role || null;
  const isBlockedRole = Boolean(sessionRole && sessionRole !== "patient");

  const isPending = askAssistant.isPending;
  const trimmedInput = input.trim();
  const canSend =
    !isPending &&
    !sessionPending &&
    !isBlockedRole &&
    trimmedInput.length >= 1 &&
    trimmedInput.length <= MAX_MESSAGE_LENGTH;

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
          suggestedDoctors: reply?.suggestedDoctors ?? [],
          disclaimer: reply?.disclaimer || null,
        },
      ]);
      setInput("");
      setFailedMessage(null);
    } catch (error) {
      const friendly = describeError(error);
      setErrorMessage(friendly);
      toast.error(friendly);
      setFailedMessage(message);
    }
  };

  const handleSend = async () => {
    if (!canSend) return;
    const isRetry = failedMessage !== null && trimmedInput === failedMessage;
    await sendMessage(trimmedInput, { appendUser: !isRetry });
  };

  const handleRetry = async () => {
    if (isPending || !failedMessage) return;
    await sendMessage(failedMessage, { appendUser: false });
  };

  if (isBlockedRole) {
    return (
      <div className="flex h-full flex-col items-center justify-center py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-semibold">Available to guests and patients</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          The AI health assistant is for guests and patient accounts. Your
          current account role can&apos;t use this chat — the backend enforces
          the same rule.
        </p>
      </div>
    );
  }

  return (
    <div
      className={
        compact ? "flex h-full min-h-0 min-w-0 flex-col overflow-hidden" : undefined
      }
    >
      <div
        role="note"
        className={cn(
          "flex min-w-0 gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100",
          compact ? "shrink-0 px-3 py-2 text-xs" : "px-4 py-3 text-sm",
        )}
      >
        <TriangleAlert className={cn("shrink-0", compact ? "mt-0.5 size-4" : "mt-0.5 size-5")} aria-hidden="true" />
        <details className="min-w-0 flex-1">
          <summary className="cursor-pointer font-medium">
            General health information only — not a diagnosis or medical advice.
          </summary>
          <p className="mt-1.5">{DISCLAIMER}</p>
        </details>
      </div>

      <div
        ref={scrollRef}
        aria-live="polite"
        className={cn(
          "space-y-4 overflow-y-auto overscroll-contain rounded-3xl border bg-card p-4",
          compact
            ? "mt-2 min-h-0 min-w-0 flex-1 sm:mt-3"
            : "mt-6 max-h-[62vh] min-h-80 min-w-0 p-4 sm:p-6",
        )}
      >
        {messages.length === 0 && !isPending ? (
          <div className="flex h-full flex-col items-center justify-center py-6 text-center">
            <p className="font-semibold">Describe your symptoms to get started</p>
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
                <div key={index} className="flex min-w-0 justify-end">
                  <p className="min-w-0 max-w-[88%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-line text-primary-foreground [overflow-wrap:anywhere] sm:max-w-[78%]">
                    {message.text}
                  </p>
                </div>
              ) : (
                <AssistantMessage key={index} message={message} />
              ),
            )}
            {isPending ? (
              <div className="flex justify-start" aria-busy="true">
                <p
                  className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm text-muted-foreground"
                  aria-label="PrimeDoc AI is typing"
                >
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    {[0, 1, 2].map((dot) => (
                      <span
                        key={dot}
                        className="size-2 rounded-full bg-primary/70 motion-safe:animate-bounce"
                        style={{ animationDelay: `${dot * 150}ms` }}
                      />
                    ))}
                  </span>
                  PrimeDoc AI is typing…
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className={cn(
            "flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm",
            compact ? "mt-3" : "mt-4",
          )}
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
        className={compact ? "mt-3 shrink-0" : "mt-4 shrink-0"}
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <Label htmlFor={compact ? "ai-widget-message" : "ai-message"} className="sr-only">
          Describe your symptoms
        </Label>
        <Textarea
          id={compact ? "ai-widget-message" : "ai-message"}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder={
            sessionPending ? "Checking your session…" : "Describe your symptoms…"
          }
          rows={compact ? 2 : 3}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={isPending || sessionPending}
          aria-describedby={compact ? "ai-widget-message-meta" : "ai-message-meta"}
        />
        <div
          id={compact ? "ai-widget-message-meta" : "ai-message-meta"}
          className="mt-2 flex flex-wrap items-center justify-between gap-3"
        >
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
        <details
          className={cn(
            "shrink-0 rounded-2xl border border-dashed bg-muted/40 text-xs text-muted-foreground",
            compact ? "mt-2 px-3 py-2" : "mt-4 px-4 py-3",
          )}
        >
          <summary className="cursor-pointer font-medium text-foreground">
            Privacy information
          </summary>
          <p className="mt-1.5 leading-relaxed">
            Symptom messages are sent to Google Gemini API for processing.
            PrimeDoc does not persist chat history. This conversation exists
            only on this page while you use it.
          </p>
        </details>
      ) : null}
    </div>
  );
}
