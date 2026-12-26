"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";
import { authClient } from "@/lib/auth-client";
import { getAbsoluteCallbackUrl, getSafeCallbackUrl } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);

  const safeCallback = getSafeCallbackUrl(
    searchParams.get("callbackUrl") || searchParams.get("callbackURL"),
  );
  const absoluteCallback = getAbsoluteCallbackUrl(safeCallback);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async ({ email, password }) => {
    const { error } = await authClient.signIn.email({
      email,
      password,
      callbackURL: absoluteCallback,
    });

    if (error) {
      const message = error.message || "Unable to sign in. Please try again.";
      setError("root", { message });
      toast.error(message);
      return;
    }

    toast.success("Welcome back to PrimeDoc");
    router.push(safeCallback);
    router.refresh();
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to manage your PrimeDoc appointments and profile."
      footer={
        <>
          New to PrimeDoc?{" "}
          <Link href="/register" className="font-semibold text-primary hover:text-primary/80">
            Create an account
          </Link>
        </>
      }
    >
      <GoogleButton callbackUrl={absoluteCallback} />

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          or continue with email
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium">
            Email address
          </label>
          <Input
            id="login-email"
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
          <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium">
            Password
          </label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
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
          {isSubmitting ? "Signing in…" : "Login"}
        </Button>
      </form>
    </AuthLayout>
  );
}
