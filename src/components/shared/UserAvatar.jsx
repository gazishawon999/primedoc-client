"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function getInitials(user) {
  const source =
    (typeof user === "string" ? user : user?.name || user?.email || "?").trim() ||
    "?";
  return (
    source
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

// Shared account avatar: shows the user's image when available and falls back
// to initials when there is no image or the image fails to load.
export default function UserAvatar({
  user,
  src,
  className,
  fallbackClassName,
}) {
  const image = src !== undefined ? src : user?.image;
  return (
    <Avatar className={cn("shrink-0", className)}>
      {image ? <AvatarImage src={image} alt="" /> : null}
      <AvatarFallback
        className={cn(
          "bg-primary font-semibold text-primary-foreground",
          fallbackClassName,
        )}
      >
        {getInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
}
