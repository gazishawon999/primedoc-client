"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export default function GoogleButton({ callbackUrl, label = "Continue with Google" }) {
  const [pending, setPending] = useState(false);

  const handleGoogle = async () => {
    setPending(true);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: callbackUrl,
    });
    if (error) {
      setPending(false);
      toast.error(error.message || "Could not start Google sign-in. Please try again.");
    }
    // On success the browser is redirected to Google by Better Auth.
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full"
      onClick={handleGoogle}
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : null}
      {pending ? "Redirecting to Google…" : label}
    </Button>
  );
}
