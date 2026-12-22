import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SettingsRowProps {
  label: ReactNode;
  description?: ReactNode;
  /** Connects the label to its field. */
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

/* Label and help text on the left, the field on the right (stacked on small screens). */
const SettingsRow = ({ label, description, htmlFor, children, className }: SettingsRowProps) => (
  <div className={cn("grid gap-2 border-b border-slate-100 py-4 last:border-b-0 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8", className)}>
    <div className="min-w-0">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm font-medium text-slate-800">
          {label}
        </label>
      ) : (
        <p className="text-sm font-medium text-slate-800">{label}</p>
      )}
      {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>}
    </div>
    <div className="min-w-0 md:max-w-xl">{children}</div>
  </div>
);

export default SettingsRow;
