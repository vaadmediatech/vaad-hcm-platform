import { cn } from "@/lib/utils";
import { useState } from "react";

interface PersonAvatarProps {
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
  /** Extra classes for the initials fallback only (e.g. a different background). */
  fallbackClassName?: string;
  /** Accessible name; leave out when the person's name is shown next to the picture. */
  alt?: string;
}

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-24 w-24 text-2xl",
};

/**
 * Profile photo with an initials fallback, also used when the photo fails to load.
 * Photo links are signed and expire; when a fresh link arrives the photo is tried again.
 */
const PersonAvatar = ({
  firstName,
  lastName,
  avatarUrl,
  size = "md",
  className,
  fallbackClassName,
  alt = "",
}: PersonAvatarProps) => {
  // Remember which link failed, not just "failed", so a new link gets a fresh try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase();

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedUrl(avatarUrl)}
        className={cn("shrink-0 rounded-full bg-slate-100 object-cover", sizes[size], className)}
      />
    );
  }

  return (
    <span
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary-light font-semibold text-primary",
        sizes[size],
        className,
        fallbackClassName
      )}
    >
      {initials || "?"}
    </span>
  );
};

export default PersonAvatar;
