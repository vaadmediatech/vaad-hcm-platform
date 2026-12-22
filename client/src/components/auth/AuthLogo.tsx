import vaad_logo from "@/assets/vaad_logo.png";
import { useBranding } from "@/features/settings/hooks/useBranding";
import { useState } from "react";

/* The company logo from Settings → Organization; the built-in logo until it loads or if it fails. */
const AuthLogo = () => {
  const { data: branding } = useBranding();
  const [logoFailed, setLogoFailed] = useState(false);
  const customLogo = !logoFailed ? branding?.logo_url : null;

  return (
    <img
      src={customLogo || vaad_logo}
      alt={branding?.name || "VAAD HR"}
      onError={() => setLogoFailed(true)}
      className={customLogo ? "h-10 w-auto max-w-48 object-contain" : "h-8 w-auto"}
    />
  );
};

export default AuthLogo;
