"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useCreateSlot, useUpdateSlot } from "@/hooks/useOperatorProfile";
import { getAppointmentStartInstant } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function isRealDateString(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
}

function timeToMinutes(value) {
  const [hours, minutes] = String(value).split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

// Mirrors the backend slot validator: real YYYY-MM-DD dates, HH:mm on a
// 5-minute grid, duration 5-240 minutes, future start (Asia/Dhaka),
// fee > 0 and <= 1,000,000, mode in-person|online.
const slotSchema = z
  .object({
    date: z.string().min(1, "Date is required").refine(isRealDateString, "Enter a valid date"),
    startTime: z
      .string()
      .refine(isValidTime, "Enter a valid start time")
      .refine(
        (value) => timeToMinutes(value) % 5 === 0,
        "Times must be on 5-minute steps",
      ),
    endTime: z
      .string()
      .refine(isValidTime, "Enter a valid end time")
      .refine(
        (value) => timeToMinutes(value) % 5 === 0,
        "Times must be on 5-minute steps",
      ),
    fee: z
      .number({ error: "Enter a consultation fee" })
      .finite("Enter a valid fee")
      .positive("Fee must be greater than 0")
      .max(1000000, "Fee is too high"),
    mode: z.enum(["in-person", "online"], { message: "Select a consultation mode" }),
  })
  .superRefine((values, ctx) => {
    const start = timeToMinutes(values.startTime);
    const end = timeToMinutes(values.endTime);
    if (end <= start) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after start time",
      });
      return;
    }
    const duration = end - start;
    if (duration < 5 || duration > 240) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Slot duration must be between 5 and 240 minutes",
      });
      return;
    }
    const startInstant = getAppointmentStartInstant({
      date: values.date,
      startTime: values.startTime,
    });
    if (!startInstant || startInstant <= new Date()) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: "Slot must start in the future",
      });
    }
  });

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {error.message}
    </p>
  );
}

const EMPTY_VALUES = {
  date: "",
  startTime: "10:00",
  endTime: "10:30",
  fee: "",
  mode: "in-person",
};

export default function SlotForm({ initialSlot = null, onSuccess, onCancel }) {
  const isEditing = Boolean(initialSlot);
  const createSlot = useCreateSlot();
  const updateSlot = useUpdateSlot();
  const isPending = createSlot.isPending || updateSlot.isPending;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(slotSchema),
    defaultValues: initialSlot
      ? {
          date: initialSlot.date,
          startTime: initialSlot.startTime,
          endTime: initialSlot.endTime,
          fee: initialSlot.fee,
          mode: initialSlot.mode,
        }
      : EMPTY_VALUES,
  });

  const onSubmit = async (values) => {
    const payload = {
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      fee: values.fee,
      mode: values.mode,
    };

    try {
      const result = isEditing
        ? await updateSlot.mutateAsync({
            slotId: initialSlot.id,
            doctorId: initialSlot.doctorId,
            ...payload,
          })
        : await createSlot.mutateAsync(payload);

      toast.success(isEditing ? "Slot updated" : "Slot created");
      if (!isEditing) {
        reset(EMPTY_VALUES);
      }
      onSuccess?.(result?.data);
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        "Could not save this slot. Please try again.";
      setError("root", { message });
      toast.error(message);
    }
  };

  const pending = isPending || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${isEditing ? "edit" : "create"}-slot-date`}>Date *</Label>
          <Input
            id={`${isEditing ? "edit" : "create"}-slot-date`}
            type="date"
            className="mt-1.5 h-11"
            aria-invalid={Boolean(errors.date)}
            disabled={pending}
            {...register("date")}
          />
          <FieldError error={errors.date} />
        </div>
        <div>
          <Label htmlFor={`${isEditing ? "edit" : "create"}-slot-mode`}>Mode *</Label>
          <select
            id={`${isEditing ? "edit" : "create"}-slot-mode`}
            className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-base shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            disabled={pending}
            {...register("mode")}
          >
            <option value="in-person">In-person</option>
            <option value="online">Online</option>
          </select>
          <FieldError error={errors.mode} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor={`${isEditing ? "edit" : "create"}-slot-start`}>Start time *</Label>
          <Input
            id={`${isEditing ? "edit" : "create"}-slot-start`}
            type="time"
            step={300}
            className="mt-1.5 h-11"
            aria-invalid={Boolean(errors.startTime)}
            disabled={pending}
            {...register("startTime")}
          />
          <FieldError error={errors.startTime} />
        </div>
        <div>
          <Label htmlFor={`${isEditing ? "edit" : "create"}-slot-end`}>End time *</Label>
          <Input
            id={`${isEditing ? "edit" : "create"}-slot-end`}
            type="time"
            step={300}
            className="mt-1.5 h-11"
            aria-invalid={Boolean(errors.endTime)}
            disabled={pending}
            {...register("endTime")}
          />
          <FieldError error={errors.endTime} />
        </div>
        <div>
          <Label htmlFor={`${isEditing ? "edit" : "create"}-slot-fee`}>Fee (BDT) *</Label>
          <Input
            id={`${isEditing ? "edit" : "create"}-slot-fee`}
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="e.g. 1200"
            className="mt-1.5 h-11"
            aria-invalid={Boolean(errors.fee)}
            disabled={pending}
            {...register("fee", { valueAsNumber: true })}
          />
          <FieldError error={errors.fee} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Times are in Asia/Dhaka, on 5-minute steps, lasting 5–240 minutes.
        Overlapping slots for the same time are rejected.
      </p>

      {errors.root ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
        >
          {errors.root.message}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Saving…" : isEditing ? "Save changes" : "Create slot"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
