import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface KpiItem {
  label: string;
  value: number;
  icon: LucideIcon;
  /** One short line of context under the value. */
  context?: string;
  /** Makes the whole card a link to the related page. */
  href?: string;
  /** Flags a non-zero value that needs someone to act (e.g. pending approvals). */
  needsAttention?: boolean;
}

interface KpiGridProps {
  items: KpiItem[];
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

const numberFormat = new Intl.NumberFormat("en-US");

const cardBase = "rounded-xl border border-border bg-surface p-5 shadow-xs";

const KpiCard = ({ label, value, icon: Icon, context, href, needsAttention }: KpiItem) => {
  const attention = needsAttention && value > 0;

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
          <Icon aria-hidden="true" className="h-4.5 w-4.5" />
        </span>
      </div>

      <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
        {numberFormat.format(value)}
      </p>

      <div className="mt-2 flex min-h-5 items-center justify-between gap-2">
        {attention ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
            Needs attention
          </span>
        ) : (
          <p className="truncate text-xs text-muted">{context}</p>
        )}

        {href && (
          <ArrowUpRight
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-muted-light transition-colors group-hover:text-primary"
          />
        )}
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        to={href}
        className={cn(
          cardBase,
          "group block transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        )}
      >
        {content}
      </Link>
    );
  }

  return <div className={cardBase}>{content}</div>;
};

/** A row of headline numbers with shared loading and error states. */
const KpiGrid = ({ items, isLoading, error, onRetry }: KpiGridProps) => {
  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" />
          <p className="text-sm text-red-800">Unable to load dashboard figures.</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {isLoading
        ? Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className={cn(cardBase, "animate-pulse")} aria-hidden="true">
              <div className="flex items-start justify-between">
                <div className="h-4 w-28 rounded bg-slate-100" />
                <div className="h-9 w-9 rounded-lg bg-slate-100" />
              </div>
              <div className="mt-3 h-8 w-16 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-32 rounded bg-slate-100" />
            </div>
          ))
        : items.map((item) => <KpiCard key={item.label} {...item} />)}
    </div>
  );
};

export default KpiGrid;
