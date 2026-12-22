import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "success" | "info" | "warning";

const tones: Record<Tone, { box: string; icon: ReactNode }> = {
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: <CheckCircle2 aria-hidden="true" className="h-4.5 w-4.5 text-emerald-600" />,
  },
  info: {
    box: "border-sky-200 bg-sky-50 text-sky-900",
    icon: <Info aria-hidden="true" className="h-4.5 w-4.5 text-sky-600" />,
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <AlertTriangle aria-hidden="true" className="h-4.5 w-4.5 text-amber-600" />,
  },
};

/* A short message at the top of an auth form (signed out, link expired...). */
const AuthNotice = ({
  tone,
  title,
  children,
  className,
}: {
  tone: Tone;
  title: string;
  children?: ReactNode;
  className?: string;
}) => (
  <div
    role={tone === "warning" ? "alert" : "status"}
    className={cn(
      "flex gap-3 rounded-lg border px-3.5 py-3 text-sm auth-enter",
      tones[tone].box,
      className
    )}
  >
    <span className="mt-0.5 shrink-0">{tones[tone].icon}</span>
    <div className="min-w-0">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-0.5 opacity-90">{children}</div>}
    </div>
  </div>
);

export default AuthNotice;
