"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  Download,
  Eye,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useDeleteOwnDocument,
  useDownloadOwnDocument,
  useOwnDocuments,
  useUploadOwnDocument,
} from "@/hooks/useOperatorProfile";
import {
  DOCTOR_DOCUMENT_ACCEPT,
  DOCTOR_DOCUMENT_KINDS,
  DOCTOR_DOCUMENT_MAX_MB,
  DOCTOR_DOCUMENT_TYPES_LABEL,
  formatDocumentKind,
  formatDocumentSize,
  formatDocumentType,
  formatDocumentUploadedAt,
  getDoctorDocumentErrorMessage,
  triggerBlobDownload,
  validateDoctorDocumentFile,
} from "@/lib/doctorDocuments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const DOCUMENT_UI = {
  license: {
    title: "Medical license",
    shortLabel: "license",
    emptyText: "No medical license uploaded yet.",
    uploadLabel: "Upload license",
    replaceLabel: "Replace license",
    deleteLabel: "Delete license",
    icon: FileText,
  },
  certificate: {
    title: "Certificate",
    shortLabel: "certificate",
    emptyText: "No certificate uploaded yet.",
    uploadLabel: "Upload certificate",
    replaceLabel: "Replace certificate",
    deleteLabel: "Delete certificate",
    icon: ShieldCheck,
  },
};

function DocumentSkeleton() {
  return (
    <div aria-busy="true" className="mt-4 grid gap-4 md:grid-cols-2">
      <span className="sr-only">Loading your documents…</span>
      {DOCTOR_DOCUMENT_KINDS.map((kind) => (
        <div key={kind} className="rounded-2xl border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-9 rounded-lg" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-24 rounded-xl" />
          <div className="mt-4 flex gap-2">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DoctorDocumentsCard({ verificationStatus }) {
  const { data, isLoading, isError, error, refetch } = useOwnDocuments();
  const uploadDocument = useUploadOwnDocument();
  const deleteDocument = useDeleteOwnDocument();
  const downloadDocument = useDownloadOwnDocument();

  const [slotErrors, setSlotErrors] = useState({});
  const [confirmState, setConfirmState] = useState(null);
  const [activeDownload, setActiveDownload] = useState(null);
  const [preview, setPreview] = useState(null);

  const licenseInputRef = useRef(null);
  const certificateInputRef = useRef(null);
  const previewUrlRef = useRef(null);

  // Revoke the object URL created for the currently open preview when the
  // card unmounts. Kept separate from state so StrictMode double-effects do
  // not revoke a freshly-created URL.
  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    },
    [],
  );

  const documents = Array.isArray(data?.data) ? data.data : [];
  const documentsByKind = {};
  for (const document of documents) {
    documentsByKind[document.kind] = document;
  }

  // Uploads, replacements, and deletes are server-enforced to profiles that
  // are pending or rejected (409 otherwise). Reflect that rule in the UI:
  // viewing/downloading stays available for every status.
  const documentsLocked =
    verificationStatus === "verified" || verificationStatus === "suspended";

  const uploadingKind = uploadDocument.isPending
    ? uploadDocument.variables?.kind
    : null;
  const deletingKind = deleteDocument.isPending
    ? deleteDocument.variables?.kind
    : null;
  const writeBusy = Boolean(uploadingKind || deletingKind);
  const downloading = downloadDocument.isPending ? activeDownload : null;

  const setSlotError = (kind, message) => {
    setSlotErrors((previous) => ({ ...previous, [kind]: message }));
  };

  const uploadFile = async (kind, file) => {
    const ui = DOCUMENT_UI[kind];
    try {
      const response = await uploadDocument.mutateAsync({ kind, file });
      toast.success(response?.message || `${ui.title} uploaded`);
      setSlotError(kind, "");
      setConfirmState(null);
    } catch (uploadError) {
      const message = getDoctorDocumentErrorMessage(
        uploadError,
        `Could not upload your ${ui.shortLabel}. Please try again.`,
      );
      setSlotError(kind, message);
      toast.error(message);
      setConfirmState(null);
    }
  };

  const handleFileChange = (kind, event) => {
    const input = event.target;
    const file = input.files?.[0];
    // Reset so selecting the same file again still fires a change event.
    input.value = "";
    if (!file) return;

    const validationError = validateDoctorDocumentFile(file);
    if (validationError) {
      setSlotError(kind, validationError);
      toast.error(validationError);
      return;
    }

    setSlotError(kind, "");
    if (documentsByKind[kind]) {
      setConfirmState({ action: "replace", kind, file });
      return;
    }
    uploadFile(kind, file);
  };

  const handleDelete = async (kind) => {
    const ui = DOCUMENT_UI[kind];
    try {
      const response = await deleteDocument.mutateAsync({ kind });
      toast.success(response?.message || `${ui.title} deleted`);
      setSlotError(kind, "");
      setConfirmState(null);
    } catch (deleteError) {
      const status = deleteError?.response?.status;
      const message = getDoctorDocumentErrorMessage(
        deleteError,
        `Could not delete your ${ui.shortLabel}. Please try again.`,
      );
      setSlotError(kind, message);
      toast.error(message);
      setConfirmState(null);
      if (status === 404) {
        refetch();
      }
    }
  };

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
  };

  const handleDownload = async (kind, mode) => {
    if (downloadDocument.isPending) return;
    setSlotError(kind, "");
    setActiveDownload({ kind, mode });
    try {
      const result = await downloadDocument.mutateAsync({ kind });
      if (mode === "download") {
        triggerBlobDownload(result.blob, result.filename, `doctor-${kind}`);
        toast.success(`${DOCUMENT_UI[kind].title} downloaded`);
      } else {
        const objectUrl = URL.createObjectURL(result.blob);
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        previewUrlRef.current = objectUrl;
        setPreview({
          kind,
          url: objectUrl,
          blob: result.blob,
          contentType: result.contentType,
          filename: result.filename,
        });
      }
    } catch (downloadError) {
      const status = downloadError?.response?.status ?? downloadError?.status;
      const message = getDoctorDocumentErrorMessage(
        downloadError,
        "Could not download this document. Please try again.",
      );
      setSlotError(kind, message);
      toast.error(message);
      if (status === 404) {
        refetch();
      }
    } finally {
      setActiveDownload(null);
    }
  };

  const confirmKind = confirmState?.kind;
  const confirmDoc = confirmKind ? documentsByKind[confirmKind] : null;
  const confirmUi = confirmKind ? DOCUMENT_UI[confirmKind] : null;
  const previewDoc = preview ? documentsByKind[preview.kind] : null;
  const previewUi = preview ? DOCUMENT_UI[preview.kind] : null;
  const previewMeta = preview
    ? [
        formatDocumentType(previewDoc?.contentType || preview.contentType),
        previewDoc ? formatDocumentSize(previewDoc.size) : null,
        previewDoc
          ? `Uploaded ${formatDocumentUploadedAt(previewDoc.uploadedAt)}`
          : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  return (
    <section aria-labelledby="doctor-documents-heading" className="mt-8">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="doctor-documents-heading" className="text-xl font-semibold">
            Verification documents
          </h2>
          <p className="text-sm text-muted-foreground">
            Upload your medical license and certificate for admin review.
          </p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <span>Only you and PrimeDoc admins can view these documents.</span>
      </p>

      {documentsLocked ? (
        <p
          role="note"
          className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-900/30 dark:text-amber-200"
        >
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Your documents are locked because your profile is{" "}
            {verificationStatus === "verified" ? "verified" : "suspended"}. They
            can only be replaced or removed while your profile is pending or
            rejected.
          </span>
        </p>
      ) : null}

      {isLoading ? (
        <DocumentSkeleton />
      ) : isError ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center"
        >
          <AlertTriangle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h3 className="mt-3 font-semibold">Could not load your documents</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {getDoctorDocumentErrorMessage(
              error,
              "We could not load your verification documents right now. Please try again.",
            )}
          </p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {DOCTOR_DOCUMENT_KINDS.map((kind) => {
            const ui = DOCUMENT_UI[kind];
            const Icon = ui.icon;
            const document = documentsByKind[kind];
            const inputRef =
              kind === "license" ? licenseInputRef : certificateInputRef;
            const slotError = slotErrors[kind];
            const isUploading = uploadingKind === kind;
            const isDeleting = deletingKind === kind;
            const isViewing = downloading?.kind === kind && downloading.mode === "view";
            const isSaving = downloading?.kind === kind && downloading.mode === "download";
            const slotBusy = isUploading || isDeleting || isViewing || isSaving;

            return (
              <article
                key={kind}
                aria-labelledby={`doctor-document-${kind}-heading`}
                aria-busy={slotBusy}
                className="flex flex-col rounded-2xl border bg-background/60 p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3
                        id={`doctor-document-${kind}-heading`}
                        className="font-semibold"
                      >
                        {ui.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {DOCTOR_DOCUMENT_TYPES_LABEL} · max {DOCTOR_DOCUMENT_MAX_MB} MB
                      </p>
                    </div>
                  </div>
                  <Badge variant={document ? "secondary" : "outline"} className="shrink-0">
                    {document ? "Uploaded" : "Not uploaded"}
                  </Badge>
                </div>

                {document ? (
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-muted/40 p-3.5 text-sm">
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Document kind
                      </dt>
                      <dd className="mt-0.5 font-medium">{formatDocumentKind(document.kind)}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        File type
                      </dt>
                      <dd className="mt-0.5 font-medium">{formatDocumentType(document.contentType)}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Size
                      </dt>
                      <dd className="mt-0.5 font-medium">{formatDocumentSize(document.size)}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Upload date
                      </dt>
                      <dd className="mt-0.5 font-medium">{formatDocumentUploadedAt(document.uploadedAt)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed bg-muted/30 px-3.5 py-4 text-sm text-muted-foreground">
                    {ui.emptyText}
                  </p>
                )}

                {slotError ? (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
                  >
                    {slotError}
                  </p>
                ) : null}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <input
                    ref={inputRef}
                    id={`doctor-document-${kind}-input`}
                    type="file"
                    accept={DOCTOR_DOCUMENT_ACCEPT}
                    className="sr-only"
                    aria-label={document ? ui.replaceLabel : ui.uploadLabel}
                    onChange={(event) => handleFileChange(kind, event)}
                    disabled={Boolean(writeBusy)}
                  />
                  <Button
                    type="button"
                    variant={document ? "outline" : "default"}
                    size="sm"
                    onClick={() => inputRef.current?.click()}
                    disabled={Boolean(writeBusy) || documentsLocked}
                    title={
                      documentsLocked
                        ? "Documents are locked while your profile is verified or suspended"
                        : undefined
                    }
                  >
                    {isUploading ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : document ? (
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Upload className="size-3.5" aria-hidden="true" />
                    )}
                    {isUploading
                      ? "Uploading…"
                      : document
                        ? ui.replaceLabel
                        : ui.uploadLabel}
                  </Button>

                  {document ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(kind, "view")}
                        disabled={slotBusy || Boolean(downloading)}
                      >
                        {isViewing ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Eye className="size-3.5" aria-hidden="true" />
                        )}
                        {isViewing ? "Opening…" : "View"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(kind, "download")}
                        disabled={slotBusy || Boolean(downloading)}
                      >
                        {isSaving ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Download className="size-3.5" aria-hidden="true" />
                        )}
                        {isSaving ? "Downloading…" : "Download"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setConfirmState({ action: "delete", kind })}
                        disabled={slotBusy || documentsLocked}
                        aria-label={ui.deleteLabel}
                      >
                        {isDeleting ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        )}
                        {isDeleting ? "Deleting…" : "Delete"}
                      </Button>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Replace / delete confirmation */}
      <Dialog
        open={Boolean(confirmState)}
        onOpenChange={(next) => {
          if (!next && writeBusy) return;
          if (!next) setConfirmState(null);
        }}
      >
        <DialogContent>
          {confirmState?.action === "replace" && confirmUi ? (
            <>
              <DialogHeader>
                <DialogTitle>Replace {confirmUi.shortLabel} document?</DialogTitle>
                <DialogDescription>
                  {confirmDoc
                    ? `Your current ${confirmUi.shortLabel} (${formatDocumentType(confirmDoc.contentType)}, ${formatDocumentSize(confirmDoc.size)}, uploaded ${formatDocumentUploadedAt(confirmDoc.uploadedAt)}) will be replaced by “${confirmState.file.name}” (${formatDocumentSize(confirmState.file.size)}). `
                    : ""}
                  Only you and PrimeDoc admins can view the new file.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmState(null)}
                  disabled={writeBusy}
                >
                  Keep current
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    uploadFile(confirmState.kind, confirmState.file)
                  }
                  disabled={writeBusy}
                >
                  {writeBusy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="size-4" aria-hidden="true" />
                  )}
                  {writeBusy ? "Uploading…" : "Replace document"}
                </Button>
              </DialogFooter>
            </>
          ) : confirmState?.action === "delete" && confirmUi ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete {confirmUi.shortLabel} document?</DialogTitle>
                <DialogDescription>
                  Your {confirmUi.shortLabel} document will be permanently
                  removed. You will need to upload it again before admin review.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmState(null)}
                  disabled={writeBusy}
                >
                  Keep document
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => handleDelete(confirmState.kind)}
                  disabled={writeBusy}
                >
                  {writeBusy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="size-4" aria-hidden="true" />
                  )}
                  {writeBusy ? "Deleting…" : "Delete document"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Authenticated document preview (blob object URL only) */}
      <Dialog
        open={Boolean(preview)}
        onOpenChange={(next) => {
          if (!next) closePreview();
        }}
      >
        <DialogContent className="sm:max-w-3xl">
          {preview && previewUi ? (
            <>
              <DialogHeader>
                <DialogTitle>{previewUi.title} document</DialogTitle>
                <DialogDescription>{previewMeta}</DialogDescription>
              </DialogHeader>
              {preview.contentType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  alt={`${previewUi.title} document preview`}
                  className="max-h-[65vh] w-full rounded-xl border bg-muted/30 object-contain"
                />
              ) : (
                <iframe
                  src={preview.url}
                  title={`${previewUi.title} document preview`}
                  className="h-[65vh] w-full rounded-xl border bg-muted/30"
                />
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closePreview}>
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    triggerBlobDownload(
                      preview.blob,
                      preview.filename,
                      `doctor-${preview.kind}`,
                    );
                    toast.success(`${previewUi.title} downloaded`);
                  }}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Download
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
