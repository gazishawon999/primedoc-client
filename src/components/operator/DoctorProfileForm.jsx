"use client";

import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useDepartments } from "@/hooks/useDoctors";
import { useCreateDoctorProfile } from "@/hooks/useOperatorProfile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Mirrors the backend validator (src/validators/doctorProfile.js) exactly:
// required name/specialization/department/location (<=100), 1-10
// qualifications with degree (<=100) + institution (<=150), experience
// integer 0-60, fee > 0 and <= 1,000,000, optional image http(s) URL
// <=500, bio <=1000, clinic <=150, availability note <=200 with 1-2 modes.
const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  specialization: z
    .string()
    .trim()
    .min(1, "Specialization is required")
    .max(100, "Specialization is too long"),
  department: z.string().min(1, "Select a department"),
  qualifications: z
    .array(
      z.object({
        degree: z.string().trim().min(1, "Degree is required").max(100, "Degree is too long"),
        institution: z
          .string()
          .trim()
          .min(1, "Institution is required")
          .max(150, "Institution is too long"),
      }),
    )
    .min(1, "Add at least one qualification")
    .max(10, "Up to 10 qualifications"),
  experienceYears: z
    .number({ error: "Enter years of experience" })
    .int("Enter whole years")
    .min(0, "Experience cannot be negative")
    .max(60, "Experience must be 60 years or less"),
  consultationFee: z
    .number({ error: "Enter your consultation fee" })
    .finite("Enter a valid fee")
    .positive("Fee must be greater than 0")
    .max(1000000, "Fee is too high"),
  location: z.string().trim().min(1, "Location is required").max(100, "Location is too long"),
  clinicName: z.string().trim().max(150, "Clinic name is too long").optional(),
  bio: z.string().trim().max(1000, "Bio must be 1000 characters or fewer").optional(),
  image: z
    .string()
    .trim()
    .max(500, "Image URL is too long")
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const url = new URL(value);
          return url.protocol === "http:" || url.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Enter a valid http(s) image URL" },
    )
    .optional(),
  availabilityNote: z
    .string()
    .trim()
    .max(200, "Availability note must be 200 characters or fewer")
    .optional(),
  modes: z
    .array(z.enum(["in-person", "online"]))
    .min(1, "Select at least one consultation mode")
    .max(2, "Select up to two consultation modes"),
});

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {error.message}
    </p>
  );
}

export default function DoctorProfileForm({ onCreated, onDuplicate }) {
  const { data: departmentsData, isLoading: departmentsLoading } = useDepartments();
  const departments = departmentsData?.data || [];
  const createProfile = useCreateDoctorProfile();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      specialization: "",
      department: "",
      qualifications: [{ degree: "", institution: "" }],
      experienceYears: "",
      consultationFee: "",
      location: "",
      clinicName: "",
      bio: "",
      image: "",
      availabilityNote: "",
      modes: ["in-person"],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "qualifications",
  });

  const selectedDepartment = useWatch({ control, name: "department" });
  const isPending = isSubmitting || createProfile.isPending;

  const buildPayload = (values) => {
    const payload = {
      name: values.name.trim(),
      specialization: values.specialization.trim(),
      department: values.department,
      qualifications: values.qualifications.map((qualification) => ({
        degree: qualification.degree.trim(),
        institution: qualification.institution.trim(),
      })),
      experienceYears: values.experienceYears,
      consultationFee: values.consultationFee,
      location: values.location.trim(),
      availability: {
        note: values.availabilityNote?.trim() || "",
        modes: values.modes,
      },
    };
    if (values.clinicName?.trim()) payload.clinicName = values.clinicName.trim();
    if (values.image?.trim()) payload.image = values.image.trim();
    if (values.bio?.trim()) payload.bio = values.bio.trim();
    return payload;
  };

  const onSubmit = async (values) => {
    try {
      const payload = buildPayload(values);
      await createProfile.mutateAsync(payload);
      toast.success("Doctor profile created — pending verification");
      onCreated?.();
    } catch (error) {
      const status = error?.response?.status;
      const serverMessage = error?.response?.data?.message;
      if (status === 409) {
        const message =
          serverMessage ||
          "A doctor profile already exists for your account. Refreshing…";
        setError("root", { message });
        toast.error(message);
        onDuplicate?.();
        return;
      }
      const message = serverMessage || "Could not create your profile. Please try again.";
      setError("root", { message });
      toast.error(message);
    }
  };

  const inputClass = "h-11";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="profile-name">Full name *</Label>
          <Input
            id="profile-name"
            className={`mt-1.5 ${inputClass}`}
            placeholder="Dr. Your Name"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          <FieldError error={errors.name} />
        </div>
        <div>
          <Label htmlFor="profile-specialization">Specialization *</Label>
          <Input
            id="profile-specialization"
            className={`mt-1.5 ${inputClass}`}
            placeholder="e.g. Interventional Cardiology"
            aria-invalid={Boolean(errors.specialization)}
            {...register("specialization")}
          />
          <FieldError error={errors.specialization} />
        </div>
      </div>

      <div>
        <Label htmlFor="profile-department">Department *</Label>
        <Select
          value={selectedDepartment || undefined}
          items={departments.map((department) => ({ value: department.slug, label: department.name }))}
          onValueChange={(value) =>
            setValue("department", value, { shouldValidate: true, shouldDirty: true })
          }
          disabled={departmentsLoading}
        >
          <SelectTrigger id="profile-department" className="mt-1.5 h-11 w-full">
            <SelectValue
              placeholder={departmentsLoading ? "Loading departments…" : "Select a department"}
            />
          </SelectTrigger>
          <SelectContent>
            {departments.map((department) => (
              <SelectItem key={department.id} value={department.slug}>
                {department.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError error={errors.department} />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Qualifications *</legend>
        <div className="mt-2 space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div>
                <span className="sr-only">Degree {index + 1}</span>
                <Input
                  aria-label={`Degree ${index + 1}`}
                  placeholder="Degree, e.g. MBBS"
                  className={inputClass}
                  aria-invalid={Boolean(errors.qualifications?.[index]?.degree)}
                  {...register(`qualifications.${index}.degree`)}
                />
                <FieldError error={errors.qualifications?.[index]?.degree} />
              </div>
              <div>
                <span className="sr-only">Institution {index + 1}</span>
                <Input
                  aria-label={`Institution ${index + 1}`}
                  placeholder="Institution"
                  className={inputClass}
                  aria-invalid={Boolean(errors.qualifications?.[index]?.institution)}
                  {...register(`qualifications.${index}.institution`)}
                />
                <FieldError error={errors.qualifications?.[index]?.institution} />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                className="mt-0 sm:self-start"
                onClick={() => remove(index)}
                disabled={fields.length <= 1 || isPending}
                aria-label={`Remove qualification ${index + 1}`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
        {errors.qualifications && !Array.isArray(errors.qualifications) ? (
          <FieldError error={errors.qualifications} />
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => append({ degree: "", institution: "" })}
          disabled={fields.length >= 10 || isPending}
        >
          <Plus className="size-4" aria-hidden="true" />
          Add qualification
        </Button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="profile-experience">Years of experience *</Label>
          <Input
            id="profile-experience"
            type="number"
            inputMode="numeric"
            min={0}
            max={60}
            step={1}
            placeholder="e.g. 10"
            className={`mt-1.5 ${inputClass}`}
            aria-invalid={Boolean(errors.experienceYears)}
            {...register("experienceYears", { valueAsNumber: true })}
          />
          <FieldError error={errors.experienceYears} />
        </div>
        <div>
          <Label htmlFor="profile-fee">Consultation fee (BDT) *</Label>
          <Input
            id="profile-fee"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="e.g. 1200"
            className={`mt-1.5 ${inputClass}`}
            aria-invalid={Boolean(errors.consultationFee)}
            {...register("consultationFee", { valueAsNumber: true })}
          />
          <FieldError error={errors.consultationFee} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="profile-location">Location *</Label>
          <Input
            id="profile-location"
            className={`mt-1.5 ${inputClass}`}
            placeholder="City or area"
            autoComplete="address-level2"
            aria-invalid={Boolean(errors.location)}
            {...register("location")}
          />
          <FieldError error={errors.location} />
        </div>
        <div>
          <Label htmlFor="profile-clinic">Clinic / affiliation</Label>
          <Input
            id="profile-clinic"
            className={`mt-1.5 ${inputClass}`}
            placeholder="Clinic or hospital (optional)"
            aria-invalid={Boolean(errors.clinicName)}
            {...register("clinicName")}
          />
          <FieldError error={errors.clinicName} />
        </div>
      </div>

      <div>
        <Label htmlFor="profile-image">Profile image URL</Label>
        <Input
          id="profile-image"
          type="url"
          inputMode="url"
          placeholder="https://… (optional)"
          className={`mt-1.5 ${inputClass}`}
          aria-invalid={Boolean(errors.image)}
          {...register("image")}
        />
        <FieldError error={errors.image} />
      </div>

      <div>
        <Label htmlFor="profile-bio">Bio</Label>
        <Textarea
          id="profile-bio"
          rows={4}
          placeholder="A short professional summary (optional)"
          className="mt-1.5"
          aria-invalid={Boolean(errors.bio)}
          {...register("bio")}
        />
        <FieldError error={errors.bio} />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Consultation modes *</legend>
        <div className="mt-2 flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              value="in-person"
              className="size-4 accent-primary"
              {...register("modes")}
            />
            In-person
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              value="online"
              className="size-4 accent-primary"
              {...register("modes")}
            />
            Online
          </label>
        </div>
        <FieldError error={errors.modes} />
      </fieldset>

      <div>
        <Label htmlFor="profile-availability-note">Availability note</Label>
        <Input
          id="profile-availability-note"
          className={`mt-1.5 ${inputClass}`}
          placeholder="e.g. Sat-Thu, 10 AM - 8 PM (optional)"
          aria-invalid={Boolean(errors.availabilityNote)}
          {...register("availabilityNote")}
        />
        <FieldError error={errors.availabilityNote} />
      </div>

      {errors.root ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
        >
          {errors.root.message}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isPending}>
        {isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
        {isPending ? "Creating profile…" : "Create doctor profile"}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Your profile starts as <strong>pending verification</strong> and stays
        hidden from doctor search until an admin approves it. Profile editing
        is not available yet — please enter accurate details.
      </p>
    </form>
  );
}
