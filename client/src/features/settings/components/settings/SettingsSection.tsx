import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  description?: ReactNode;
  /** Button or badge on the right of the header. */
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}

/* One card of settings: header (title, description, action), body, optional footer. */
const SettingsSection = ({
  title,
  description,
  action,
  children,
  footer,
  className,
  bodyClassName,
  id,
}: SettingsSectionProps) => (
  <section
    id={id}
    aria-labelledby={id ? `${id}-title` : undefined}
    className={cn("overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]", className)}
  >
    <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="min-w-0">
        <h3 id={id ? `${id}-title` : undefined} className="text-[15px] font-semibold text-slate-900">
          {title}
        </h3>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>

    <div className={cn("px-5 py-2 sm:px-6", bodyClassName)}>{children}</div>

    {footer && <footer className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-sm text-slate-500 sm:px-6">{footer}</footer>}
  </section>
);

export default SettingsSection;
