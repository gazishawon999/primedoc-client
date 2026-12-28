"use client";

import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { downloadAuthenticatedTextFile } from "@/lib/download";
import { formatSlotDate, formatSlotTime } from "@/lib/format";
import { Button } from "@/components/ui/button";

// Read-only rendering of an issued (immutable) prescription plus its
// authenticated plain-text download. Used by the operator detail now and
// the patient detail later; `downloadPath` differs per role.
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

export default function PrescriptionView({ prescription, downloadPath }) {
  const [downloading, setDownloading] = useState(false);
  const issuedAtLabel = prescription.issuedAt
    ? formatTimestamp(prescription.issuedAt)
    : null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadAuthenticatedTextFile(
        downloadPath,
        `prescription-${prescription.appointmentId}.txt`,
      );
      toast.success("Prescription download started");
    } catch (error) {
      toast.error(error?.message || "Could not download the prescription. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const headerParts = [
    prescription.doctorName,
    prescription.specialization,
    prescription.clinicName,
  ].filter(Boolean);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <FileText className="size-4 text-primary" aria-hidden="true" />
            {headerParts.length ? headerParts.join(" · ") : "Prescription"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {prescription.patientName ? `Patient: ${prescription.patientName} · ` : ""}
            {formatSlotDate(prescription.appointmentDate)}{" "}
            {formatSlotTime(prescription.appointmentStartTime)} –{" "}
            {formatSlotTime(prescription.appointmentEndTime)}
            {issuedAtLabel ? ` · Issued ${issuedAtLabel}` : ""}
          </p>
        </div>
        {downloadPath ? (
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
            Download
          </Button>
        ) : null}
      </div>

      <p className="mt-4 rounded-xl bg-muted/50 px-4 py-3 text-sm leading-relaxed whitespace-pre-line">
        {prescription.text}
      </p>

      {prescription.items?.length ? (
        <ul className="mt-4 space-y-2">
          {prescription.items.map((item, index) => {
            const details = [item.dosage, item.frequency, item.duration].filter(Boolean);
            return (
              <li
                key={`${item.medicine}-${index}`}
                className="rounded-xl border px-4 py-3 text-sm"
              >
                <p className="font-medium">
                  {item.medicine}
                  {details.length ? (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      · {details.join(" · ")}
                    </span>
                  ) : null}
                </p>
                {item.instructions ? (
                  <p className="mt-0.5 text-muted-foreground">{item.instructions}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
