import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface LeavePanelProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/* The white card used across the leave pages: header row, then content. */
const LeavePanel = ({ title, description, icon, action, children, className, bodyClassName }: LeavePanelProps) => (
  <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs", className)}>
    <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600 ring-1 ring-slate-200 [&_svg]:size-4">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
    <div className={cn("min-h-0 flex-1", bodyClassName)}>{children}</div>
  </section>
);

export const PanelEmpty = ({ icon, title, description }: { icon?: ReactNode; title: string; description?: string }) => (
  <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
    {icon && (
      <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-400 ring-1 ring-slate-200 [&_svg]:size-5">
        {icon}
      </span>
    )}
    <p className="text-sm font-medium text-slate-800">{title}</p>
    {description && <p className="mt-1 max-w-xs text-xs text-slate-500">{description}</p>}
  </div>
);

export default LeavePanel;
