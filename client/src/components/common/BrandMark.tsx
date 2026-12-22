import fallbackIcon from "@/assets/vaad_icon.jpeg";
import { useBranding } from "@/features/settings/hooks/useBranding";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface BrandMarkProps {
  className?: string;
}

/*
 * Square company mark: the logo from Organization settings, or the built-in icon.
 * Falls back to the built-in icon if the logo can't load (e.g. an expired link).
 */
const BrandMark = ({ className }: BrandMarkProps) => {
  const { data } = useBranding();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const custom = data?.logo_url && data.logo_url !== failedUrl ? data.logo_url : null;

  return (
    <img
      src={custom ?? fallbackIcon}
      alt=""
      onError={() => custom && setFailedUrl(custom)}
      className={cn(
        "h-9 w-9 shrink-0 rounded-lg",
        custom ? "bg-white object-contain p-0.5" : "object-cover",
        className
      )}
    />
  );
};

export default BrandMark;
