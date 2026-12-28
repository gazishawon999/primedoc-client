"use client";

import { useState } from "react";
import {
  Download,
  Loader2,
  RotateCcw,
  Save,
  StickyNote,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { useConsultationNotes, useSaveConsultationNotes } from "@/hooks/useOperatorAppointments";
import { downloadAuthenticatedTextFile } from "@/lib/download";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

// Operator-only consultation notes for one appointment. The backend
// answers 404 when no notes exist yet — the hook surfaces that as null,
// which renders as an empty editor rather than an error. Notes are never
// exposed on patient surfaces.
const MAX_NOTES_LENGTH = 5000;

function formatTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export default function ConsultationNotesEditor({ appointmentId, canEdit, eligibilityNote }) {
  const { data, isLoading, isError, error, refetch } = useConsultationNotes(appointmentId);
  const saveNotes = useSaveConsultationNotes();
  // Draft overrides the loaded text while typing; null means "show the
  // server value" (also resets cleanly after a successful save refetch).
  const [draftText, setDraftText] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const notes = data?.data ?? null;
  const loadedText = notes?.text ?? "";
  const text = draftText ?? loadedText;

  const trimmed = text.trim();
  const updatedAtLabel = notes?.updatedAt ? formatTimestamp(notes.updatedAt) : null;
  const isSaving = saveNotes.isPending;
  const isUnchanged = trimmed === loadedText.trim();
  const canSave =
    canEdit && !isSaving && !isLoading && trimmed.length >= 1 && trimmed.length <= MAX_NOTES_LENGTH && !isUnchanged;

  const handleSave = async () => {
    if (trimmed.length < 1 || trimmed.length > MAX_NOTES_LENGTH) {
      setValidationError(
        trimmed.length < 1
          ? "Notes cannot be empty."
          : `Notes must be ${MAX_NOTES_LENGTH} characters or fewer.`,
      );
      return;
    }
    setValidationError(null);
    try {
      await saveNotes.mutateAsync({ appointmentId, text: trimmed });
      toast.success("Consultation notes saved");
      setDraftText(null);
    } catch (saveError) {
      const status = saveError?.response?.status;
      const message =
        status === 409
          ? "These notes can no longer be edited for this appointment. Refreshing the latest details…"
          : saveError?.response?.data?.message || "Could not save the notes. Please try again.";
      toast.error(message);
      if (status === 409) {
        refetch();
      }
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadAuthenticatedTextFile(
        `/operator/appointments/${appointmentId}/consultation-notes/download`,
        `consultation-notes-${appointmentId}.txt`,
      );
      toast.success("Notes download started");
    } catch (downloadError) {
      toast.error(downloadError?.message || "Could not download the notes. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section aria-labelledby="consultation-notes-heading" className="rounded-3xl border bg-card p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="consultation-notes-heading" className="flex items-center gap-2 text-lg font-semibold">
          <StickyNote className="size-5 text-primary" aria-hidden="true" />
          Consultation notes
        </h2>
        {notes ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={downloading}
            onClick={handleDownload}
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="size-4" aria-hidden="true" />
            )}
            Download notes
          </Button>
        ) : null}
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Private notes for this consultation. Patients cannot see them.
      </p>

      {isLoading ? (
        <div aria-busy="true" className="mt-4">
          <span className="sr-only">Loading consultation notes…</span>
          <Skeleton className="h-32 rounded-xl" />
        </div>
      ) : isError ? (
        <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-center">
          <TriangleAlert className="mx-auto size-6 text-destructive" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">Could not load the consultation notes</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {error?.response?.data?.message || "Please try again."}
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <div className="mt-4">
          <Label htmlFor="consultation-notes-text" className="sr-only">
            Consultation notes
          </Label>
          <Textarea
            id="consultation-notes-text"
            value={text}
            onChange={(event) => {
              setDraftText(event.target.value);
              if (validationError) setValidationError(null);
            }}
            disabled={!canEdit || isSaving}
            placeholder="Assessment, advice given, follow-up plan…"
            rows={6}
            maxLength={MAX_NOTES_LENGTH}
            aria-invalid={Boolean(validationError)}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {trimmed.length}/{MAX_NOTES_LENGTH} characters
              {updatedAtLabel ? ` · Last updated ${updatedAtLabel}` : ""}
            </p>
            {canEdit ? (
              <Button type="button" size="sm" disabled={!canSave} onClick={handleSave}>
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Save notes
              </Button>
            ) : null}
          </div>
          {validationError ? (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {validationError}
            </p>
          ) : null}
          {!canEdit && eligibilityNote ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{eligibilityNote}</p>
          ) : null}
        </div>
      )}
    </section>
  );
}
