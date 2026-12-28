"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Pill, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useCreatePrescription } from "@/hooks/useOperatorAppointments";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// Mirrors the backend prescription validator exactly: text trimmed
// 1–5000 chars; optional items 1–20 rows; medicine required (<=100),
// dosage/frequency/duration <=100, instructions <=500.
const MAX_ITEMS = 20;

function trimmedLengthBetween(min, max, messages) {
  return z
    .string()
    .refine((value) => value.trim().length >= min, messages.min)
    .refine((value) => value.trim().length <= max, messages.max);
}

function optionalTrimmed(max, message) {
  return z
    .string()
    .refine((value) => value.trim().length <= max, message)
    .optional();
}

const prescriptionSchema = z.object({
  text: trimmedLengthBetween(1, 5000, {
    min: "Prescription text is required",
    max: "Prescription text must be 5000 characters or fewer",
  }),
  items: z
    .array(
      z.object({
        medicine: trimmedLengthBetween(1, 100, {
          min: "Medicine is required",
          max: "Medicine must be 100 characters or fewer",
        }),
        dosage: optionalTrimmed(100, "Dosage must be 100 characters or fewer"),
        frequency: optionalTrimmed(100, "Frequency must be 100 characters or fewer"),
        duration: optionalTrimmed(100, "Duration must be 100 characters or fewer"),
        instructions: optionalTrimmed(500, "Instructions must be 500 characters or fewer"),
      }),
    )
    .max(MAX_ITEMS, `At most ${MAX_ITEMS} medicines can be added`),
});

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {error.message}
    </p>
  );
}

const EMPTY_VALUES = { text: "", items: [] };

export default function IssuePrescriptionDialog({ appointmentId, open, onOpenChange, onConflict }) {
  const createPrescription = useCreatePrescription();
  const isPending = createPrescription.isPending;

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: EMPTY_VALUES,
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const pending = isPending || isSubmitting;

  const handleOpenChange = (next) => {
    if (pending) return;
    onOpenChange(next);
  };

  const onSubmit = async (values) => {
    const items = (values.items || [])
      .map((item) => {
        const cleaned = { medicine: item.medicine.trim() };
        for (const field of ["dosage", "frequency", "duration", "instructions"]) {
          const value = item[field]?.trim();
          if (value) cleaned[field] = value;
        }
        return cleaned;
      })
      .filter((item) => item.medicine);

    try {
      await createPrescription.mutateAsync({
        appointmentId,
        text: values.text.trim(),
        // Never send an empty items array (backend rejects it).
        items: items.length ? items : undefined,
      });
      toast.success("Prescription issued");
      reset(EMPTY_VALUES);
      onOpenChange(false);
    } catch (error) {
      const status = error?.response?.status;
      if (status === 409) {
        toast.error("A prescription has already been issued for this appointment.");
        onConflict?.();
        onOpenChange(false);
        return;
      }
      const message =
        error?.response?.data?.message || "Could not issue the prescription. Please try again.";
      setError("root", { message });
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pill className="size-5 text-primary" aria-hidden="true" />
              Issue prescription
            </DialogTitle>
            <DialogDescription>
              This creates the appointment&apos;s prescription. It is saved as issued and
              cannot be edited or reissued afterwards.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-5">
            <div>
              <Label htmlFor="prescription-text">Prescription text *</Label>
              <Textarea
                id="prescription-text"
                rows={4}
                maxLength={5000}
                placeholder="Advice and instructions that accompany the medicines…"
                className="mt-1.5"
                aria-invalid={Boolean(errors.text)}
                disabled={pending}
                {...register("text")}
              />
              <FieldError error={errors.text} />
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">Medicines (optional)</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending || fields.length >= MAX_ITEMS}
                  onClick={() =>
                    append({ medicine: "", dosage: "", frequency: "", duration: "", instructions: "" })
                  }
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Add medicine
                </Button>
              </div>

              {fields.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No structured medicines — the prescription text above will be issued on its own.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {fields.map((field, index) => (
                    <li key={field.id} className="rounded-xl border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold">Medicine {index + 1}</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={pending}
                          onClick={() => remove(index)}
                          aria-label={`Remove medicine ${index + 1}`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor={`rx-medicine-${index}`}>Medicine *</Label>
                          <Input
                            id={`rx-medicine-${index}`}
                            className="mt-1.5 h-11"
                            maxLength={100}
                            aria-invalid={Boolean(errors.items?.[index]?.medicine)}
                            disabled={pending}
                            {...register(`items.${index}.medicine`)}
                          />
                          <FieldError error={errors.items?.[index]?.medicine} />
                        </div>
                        <div>
                          <Label htmlFor={`rx-dosage-${index}`}>Dosage</Label>
                          <Input
                            id={`rx-dosage-${index}`}
                            className="mt-1.5 h-11"
                            maxLength={100}
                            placeholder="e.g. 500mg"
                            aria-invalid={Boolean(errors.items?.[index]?.dosage)}
                            disabled={pending}
                            {...register(`items.${index}.dosage`)}
                          />
                          <FieldError error={errors.items?.[index]?.dosage} />
                        </div>
                        <div>
                          <Label htmlFor={`rx-frequency-${index}`}>Frequency</Label>
                          <Input
                            id={`rx-frequency-${index}`}
                            className="mt-1.5 h-11"
                            maxLength={100}
                            placeholder="e.g. Twice daily"
                            aria-invalid={Boolean(errors.items?.[index]?.frequency)}
                            disabled={pending}
                            {...register(`items.${index}.frequency`)}
                          />
                          <FieldError error={errors.items?.[index]?.frequency} />
                        </div>
                        <div>
                          <Label htmlFor={`rx-duration-${index}`}>Duration</Label>
                          <Input
                            id={`rx-duration-${index}`}
                            className="mt-1.5 h-11"
                            maxLength={100}
                            placeholder="e.g. 7 days"
                            aria-invalid={Boolean(errors.items?.[index]?.duration)}
                            disabled={pending}
                            {...register(`items.${index}.duration`)}
                          />
                          <FieldError error={errors.items?.[index]?.duration} />
                        </div>
                        <div className="sm:col-span-2">
                          <Label htmlFor={`rx-instructions-${index}`}>Instructions</Label>
                          <Input
                            id={`rx-instructions-${index}`}
                            className="mt-1.5 h-11"
                            maxLength={500}
                            placeholder="e.g. After food"
                            aria-invalid={Boolean(errors.items?.[index]?.instructions)}
                            disabled={pending}
                            {...register(`items.${index}.instructions`)}
                          />
                          <FieldError error={errors.items?.[index]?.instructions} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <FieldError error={errors.items} />
            </div>

            {errors.root ? (
              <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {errors.root.message}
              </p>
            ) : null}
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Pill className="size-4" aria-hidden="true" />
              )}
              Issue prescription
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
