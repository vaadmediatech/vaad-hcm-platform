import { cn } from "@/lib/utils";
import { AlertCircle, ArrowRight, Inbox } from "lucide-react";
import { Link } from "react-router-dom";

interface DashboardPanelProps {
  title: string;
  description?: string;
  /** Optional header link, e.g. "View all". */
  action?: { label: string; to: string };
  /** Optional element shown at the top right instead of / beside the action. */
  meta?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/** The standard dashboard card: titled header, optional link, padded body. */
const DashboardPanel = ({
  title,
  description,
  action,
  meta,
  className,
  bodyClassName,
  children,
}: DashboardPanelProps) => {
  const headingId = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-border bg-surface shadow-xs",
        className
      )}
    >
      <header className="flex items-start justify-between gap-4 border-b border-border-light px-5 py-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-sm font-semibold text-foreground">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted">{description}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {meta}
          {action && (
            <Link
              to={action.to}
              className="inline-flex items-center gap-1 rounded text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {action.label}
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </header>

      <div className={cn("flex flex-1 flex-col p-5", bodyClassName)}>{children}</div>
    </section>
  );
};

export default DashboardPanel;

/* ---------- Panel body states ---------- */

export const PanelSkeleton = ({ rows = 4 }: { rows?: number }) => (
  <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="flex items-center gap-3">
        <div className="h-8 w-8 shrink-0 rounded-full bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-2/5 rounded bg-slate-100" />
          <div className="h-3 w-1/4 rounded bg-slate-100" />
        </div>
        <div className="h-5 w-16 rounded-full bg-slate-100" />
      </div>
    ))}
  </div>
);

export const PanelError = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) => (
  <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
    <AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" />
    <p className="text-sm text-muted">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="rounded text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Try again
      </button>
    )}
  </div>
);

export const PanelEmpty = ({
  title,
  description,
}: {
  title: string;
  description?: string;
}) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-8 text-center">
    <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100">
      <Inbox aria-hidden="true" className="h-4.5 w-4.5 text-muted-light" />
    </span>
    <p className="text-sm font-medium text-foreground">{title}</p>
    {description && <p className="max-w-xs text-xs text-muted">{description}</p>}
  </div>
);
