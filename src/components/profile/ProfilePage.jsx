"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  Camera,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  useProfile,
  useUpdateProfile,
  useUploadAvatar,
} from "@/hooks/useProfile";
import {
  AVATAR_ACCEPT,
  AVATAR_MAX_MB,
  AVATAR_TYPES_LABEL,
  validateAvatarFile,
} from "@/lib/profile";
import { ROLE_LABELS } from "@/lib/roles";
import Reveal from "@/components/shared/Reveal";
import UserAvatar from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

// Mirrors the backend PATCH /api/profile/me validation
// (src/validators/profile.js): name 1–100 chars without control characters,
// optional phone (<=20 chars, optional +, 6–15 digits with common separators),
// optional bio (<=1000 chars). Empty phone/bio clear the stored value.
const PHONE_PATTERN = /^\+?[0-9][0-9\s\-()]*$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be 100 characters or fewer")
    .refine(
      (value) => !CONTROL_CHARACTER_PATTERN.test(value),
      "Name contains characters that are not allowed",
    ),
  phone: z
    .string()
    .trim()
    .max(20, "Phone must be 20 characters or fewer")
    .refine((value) => {
      if (!value) return true;
      if (!PHONE_PATTERN.test(value)) return false;
      const digits = value.replace(/\D/g, "");
      return digits.length >= 6 && digits.length <= 15;
    }, "Enter a valid phone number with 6–15 digits"),
  bio: z
    .string()
    .trim()
    .max(1000, "Bio must be 1000 characters or fewer"),
});

function getApiErrorMessage(error, fallback) {
  const message = error?.response?.data?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-destructive">
      {error.message}
    </p>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-busy="true" className="mt-8 space-y-6">
      <span className="sr-only">Loading your profile…</span>
      <div className="rounded-3xl border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
        </div>
        <div className="mt-8 grid gap-5 border-t pt-6 sm:grid-cols-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-20 sm:col-span-2" />
        </div>
      </div>
      <div className="rounded-3xl border bg-card p-6 sm:p-8">
        <Skeleton className="h-6 w-36" />
        <div className="mt-6 space-y-4">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-28" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { data, isLoading, isError, error, refetch } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const { refetch: refetchSession } = authClient.useSession();

  const profile = data?.data;
  const saving = updateProfile.isPending;
  const uploading = uploadAvatar.isPending;

  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarError, setAvatarError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", bio: "" },
  });

  useEffect(() => {
    if (!profile) return;
    reset({
      name: profile.name || "",
      phone: profile.phone || "",
      bio: profile.bio || "",
    });
  }, [profile, reset]);

  // Revoke only the object URL created for the current preview, and never via
  // an effect keyed on previewUrl (React StrictMode re-runs effects on mount,
  // which would revoke a freshly-created preview URL).
  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    },
    [],
  );

  const clearPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  };

  const showPreview = (file) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  };

  // Refresh the shared Better Auth session atom so the Navbar, account menu
  // and dashboard shell update the user's name/image immediately — no reload.
  const refreshSession = async () => {
    try {
      await refetchSession({ query: { disableCookieCache: true } });
    } catch {
      // Non-fatal: the profile API already succeeded and local query data is
      // updated; the session will reconcile on the next fetch.
    }
  };

  const onSubmit = async (values) => {
    clearErrors("root");
    try {
      const response = await updateProfile.mutateAsync({
        name: values.name.trim(),
        phone: values.phone.trim(),
        bio: values.bio.trim(),
      });
      toast.success(response?.message || "Profile updated");
      await refreshSession();
    } catch (mutationError) {
      const message = getApiErrorMessage(
        mutationError,
        "Could not update your profile. Please try again.",
      );
      setError("root", { message });
      toast.error(message);
    }
  };

  const handleAvatarChange = async (event) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setAvatarError("");
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      toast.error(validationError);
      return;
    }

    showPreview(file);
    try {
      const response = await uploadAvatar.mutateAsync(file);
      toast.success(response?.message || "Avatar updated");
      await refreshSession();
    } catch (uploadError) {
      const message = getApiErrorMessage(
        uploadError,
        "Could not upload your avatar. Please try again.",
      );
      setAvatarError(message);
      toast.error(message);
    } finally {
      clearPreview();
    }
  };

  if (isLoading) {
    return (
      <div>
        <Reveal>
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">
            Account
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile settings</h1>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            Manage your photo, contact details, and bio.
          </p>
        </Reveal>
        <ProfileSkeleton />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div>
        <Reveal>
          <p className="text-sm font-semibold tracking-widest text-primary uppercase">
            Account
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile settings</h1>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            Manage your photo, contact details, and bio.
          </p>
        </Reveal>
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <AlertTriangle className="mx-auto size-10 text-destructive" aria-hidden="true" />
          <h2 className="mt-4 font-semibold">Could not load your profile</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {getApiErrorMessage(
              error,
              "We could not load your profile right now. Please try again.",
            )}
          </p>
          <Button variant="outline" className="mt-5" onClick={() => refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const roleLabel = ROLE_LABELS[profile.role] || "Account";
  const savingProfile = isSubmitting || saving;

  return (
    <div>
      <Reveal>
        <p className="text-sm font-semibold tracking-widest text-primary uppercase">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Profile settings</h1>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Manage your photo, contact details, and bio. Your email and role are
          managed by PrimeDoc.
        </p>
      </Reveal>

      <Reveal delay={0.05} className="mt-8">
        <section
          aria-labelledby="profile-summary-heading"
          className="rounded-3xl border bg-card p-6 sm:p-8"
        >
          <h2 id="profile-summary-heading" className="sr-only">
            Profile summary
          </h2>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative" aria-busy={uploading}>
                <UserAvatar
                  user={profile}
                  src={previewUrl || profile.image || ""}
                  className="size-20 text-2xl"
                  fallbackClassName="text-2xl"
                />
                {uploading ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center rounded-full bg-background/75"
                  >
                    <Loader2 className="size-6 animate-spin text-primary" />
                  </span>
                ) : null}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-bold tracking-tight">
                  {profile.name}
                </h2>
                <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
                <Badge variant="secondary" className="mt-2">
                  {roleLabel}
                </Badge>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <input
                ref={fileInputRef}
                id="profile-avatar-input"
                type="file"
                accept={AVATAR_ACCEPT}
                className="sr-only"
                aria-label="Upload profile photo"
                onChange={handleAvatarChange}
                disabled={uploading}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="size-4" aria-hidden="true" />
                )}
                {uploading ? "Uploading…" : "Change photo"}
              </Button>
              <p className="text-xs text-muted-foreground">
                {AVATAR_TYPES_LABEL} · max {AVATAR_MAX_MB} MB
              </p>
              {avatarError ? (
                <p role="alert" className="max-w-xs text-sm text-destructive sm:text-right">
                  {avatarError}
                </p>
              ) : null}
            </div>
          </div>

          <dl className="mt-8 grid gap-5 border-t pt-6 sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <Mail className="size-3.5" aria-hidden="true" />
                Email
              </dt>
              <dd className="mt-1 truncate text-sm font-medium">{profile.email}</dd>
            </div>
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Role
              </dt>
              <dd className="mt-1 text-sm font-medium">{roleLabel}</dd>
            </div>
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <Phone className="size-3.5" aria-hidden="true" />
                Phone
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {profile.phone || (
                  <span className="font-normal text-muted-foreground">Not provided</span>
                )}
              </dd>
            </div>
            <div className="min-w-0 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <UserRound className="size-3.5" aria-hidden="true" />
                Bio
              </dt>
              <dd className="mt-1 text-sm leading-relaxed whitespace-pre-line">
                {profile.bio || (
                  <span className="text-muted-foreground">No bio added yet.</span>
                )}
              </dd>
            </div>
          </dl>
        </section>
      </Reveal>

      <Reveal delay={0.1} className="mt-6">
        <section
          aria-labelledby="edit-profile-heading"
          className="rounded-3xl border bg-card p-6 sm:p-8"
        >
          <h2 id="edit-profile-heading" className="text-xl font-semibold">
            Edit profile
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Update your name, phone number, and bio. Changes appear across
            PrimeDoc right away.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
            <div>
              <Label htmlFor="profile-name" className="mb-1.5">
                Full name
              </Label>
              <Input
                id="profile-name"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                className="h-11"
                aria-invalid={Boolean(errors.name)}
                disabled={savingProfile}
                {...register("name")}
              />
              <FieldError error={errors.name} />
            </div>

            <div>
              <Label htmlFor="profile-phone" className="mb-1.5">
                Phone number
              </Label>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+880 1712-345678"
                className="h-11"
                aria-invalid={Boolean(errors.phone)}
                disabled={savingProfile}
                {...register("phone")}
              />
              <FieldError error={errors.phone} />
              <p className="mt-1.5 text-xs text-muted-foreground">
                Optional. 6–15 digits; spaces, dashes, parentheses, and a leading +
                are allowed. Leave blank to remove your phone number.
              </p>
            </div>

            <div>
              <Label htmlFor="profile-bio" className="mb-1.5">
                Bio
              </Label>
              <Textarea
                id="profile-bio"
                placeholder="Tell us a little about yourself"
                className="min-h-28"
                aria-invalid={Boolean(errors.bio)}
                disabled={savingProfile}
                {...register("bio")}
              />
              <FieldError error={errors.bio} />
              <p className="mt-1.5 text-xs text-muted-foreground">
                Optional, up to 1000 characters.
              </p>
            </div>

            {errors.root ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
              >
                {errors.root.message}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {savingProfile ? "Saving…" : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={savingProfile || !isDirty}
                onClick={() => {
                  clearErrors("root");
                  reset({
                    name: profile.name || "",
                    phone: profile.phone || "",
                    bio: profile.bio || "",
                  });
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      </Reveal>
    </div>
  );
}
