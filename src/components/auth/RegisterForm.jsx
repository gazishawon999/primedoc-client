"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Stethoscope,
  UserRound,
} from "lucide-react";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";
import api from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getAbsoluteCallbackUrl, getSafeCallbackUrl } from "@/lib/auth-redirect";
import { getRoleHomePath } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PASSWORD_MESSAGE =
  "Password must be at least 6 characters long and include at least one uppercase and one lowercase letter.";

const ACCOUNT_TYPES = [
  {
    value: "patient",
    title: "Patient",
    description: "Book appointments and manage your care.",
    icon: UserRound,
  },
  {
    value: "operator",
    title: "Doctor / Operator",
    description: "Create a doctor profile for admin verification.",
    icon: Stethoscope,
  },
];

function isHttpUrlOrEmpty(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const registerSchema = z
  .object({
    role: z.enum(["patient", "operator"]),
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
    email: z.email("Enter a valid email address"),
    password: z
      .string()
      .min(6, PASSWORD_MESSAGE)
      .max(128, "Password must be at most 128 characters long.")
      .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value), PASSWORD_MESSAGE),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    image: z
      .string()
      .trim()
      .max(500, "Image URL must be 500 characters or fewer")
      .refine(isHttpUrlOrEmpty, "Enter a valid http(s) image URL"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const { refetch: refetchSession } = authClient.useSession();

  const requestedCallback =
    searchParams.get("callbackUrl") || searchParams.get("callbackURL");
  const safeCallback = getSafeCallbackUrl(requestedCallback);
  const absoluteCallback = getAbsoluteCallbackUrl(safeCallback);

  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "patient",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      image: "",
    },
  });

  const role = useWatch({ control, name: "role" });

  const onSubmit = async (values) => {
    clearErrors("root");

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      role: values.role,
    };
    const image = values.image.trim();
    if (image) {
      payload.image = image;
    }

    try {
      await api.post("/register", payload, { skipAuth: true });

      // The register response sets the Better Auth session cookie. Refresh the
      // shared session atom so the Navbar and dashboard guard see the new
      // account immediately.
      try {
        await refetchSession({ query: { disableCookieCache: true } });
      } catch {
        // Non-fatal: the account exists and navigation still proceeds.
      }

      toast.success(
        values.role === "operator"
          ? "Account created — complete your doctor profile for admin review"
          : "Account created — welcome to PrimeDoc",
      );
      const target = getSafeCallbackUrl(
        requestedCallback,
        getRoleHomePath(values.role),
      );
      router.push(target);
      router.refresh();
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        "Unable to create your account. Please try again.";
      setError("root", { message });
      toast.error(message);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      description="Join PrimeDoc as a patient or a Doctor / Operator to find and provide care."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:text-primary/80">
            Login
          </Link>
        </>
      }
    >
      {role === "patient" ? (
        <>
          <GoogleButton callbackUrl={absoluteCallback} label="Continue with Google" />

          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              or register with email
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : (
        <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          Google sign-up creates a patient account. To register as a Doctor /
          Operator, use the email form below.
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium">Account type</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ACCOUNT_TYPES.map((option) => {
              const selected = role === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                    selected
                      ? "border-primary bg-accent/50 ring-1 ring-primary"
                      : "border-input hover:bg-muted/50",
                  )}
                >
                  <input
                    type="radio"
                    value={option.value}
                    className="sr-only"
                    {...register("role")}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-lg",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <option.icon className="size-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{option.title}</span>
                      {selected ? (
                        <CheckCircle2
                          className="size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.role.message}
            </p>
          ) : null}
          {role === "operator" ? (
            <div
              role="note"
              className="mt-3 flex gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Doctor / Operator accounts require completing a doctor profile
                after sign-up and admin verification before appearing in doctor
                search. Admin accounts cannot be created through public
                registration.
              </p>
            </div>
          ) : null}
        </fieldset>

        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium">
            Full name
          </label>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className="h-11"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          {errors.name ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium">
            Email address
          </label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-11"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium">
            Password
          </label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
              className="h-11 pr-11"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4.5" aria-hidden="true" />
              ) : (
                <Eye className="size-4.5" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.password.message}
            </p>
          ) : null}
          <p className="mt-1.5 text-xs text-muted-foreground">
            At least 6 characters, with one uppercase and one lowercase letter.
          </p>
        </div>

        <div>
          <label htmlFor="register-confirm" className="mb-1.5 block text-sm font-medium">
            Confirm password
          </label>
          <Input
            id="register-confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Repeat your password"
            className="h-11"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.confirmPassword.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-image" className="mb-1.5 block text-sm font-medium">
            Profile image URL{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input
            id="register-image"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://example.com/photo.jpg"
            className="h-11"
            aria-invalid={Boolean(errors.image)}
            {...register("image")}
          />
          {errors.image ? (
            <p role="alert" className="mt-1.5 text-sm text-destructive">
              {errors.image.message}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-muted-foreground">
              An http(s) URL up to 500 characters. You can also upload a photo
              later from your profile.
            </p>
          )}
        </div>

        {errors.root ? (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
          >
            {errors.root.message}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="h-11 w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {isSubmitting
            ? "Creating account…"
            : role === "operator"
              ? "Create Doctor / Operator account"
              : "Create patient account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
