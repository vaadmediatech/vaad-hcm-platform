import { cn } from "@/lib/utils";
import { useState } from "react";

interface PersonAvatarProps {
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "md";
  className?: string;
}

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
};

/** Profile photo with an initials fallback (also used when the photo fails to load). */
const PersonAvatar = ({
  firstName,
  lastName,
  avatarUrl,
  size = "md",
  className,
}: PersonAvatarProps) => {
  const [failed, setFailed] = useState(false);
  const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase();

  if (avatarUrl && !failed) {
    return (
      <img
        src={avatarUrl}
        alt=""
        onError={() => setFailed(true)}
        className={cn("shrink-0 rounded-full object-cover", sizes[size], className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary-light font-semibold text-primary",
        sizes[size],
        className
      )}
    >
      {initials || "?"}
    </span>
  );
};

export default PersonAvatar;
