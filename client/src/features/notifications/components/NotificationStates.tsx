import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertCircle, BellOff, CheckCheck } from "lucide-react";

export const NotificationListSkeleton = ({
  rows = 4,
  comfortable = false,
}: {
  rows?: number;
  comfortable?: boolean;
}) => (
  <ul aria-busy="true" aria-label="Loading notifications" className="animate-pulse divide-y divide-border-light">
    {Array.from({ length: rows }).map((_, index) => (
      <li key={index} className={cn("flex gap-3", comfortable ? "px-7 py-4" : "px-4 py-3")}>
        <div className={cn("shrink-0 rounded-lg bg-slate-100", comfortable ? "h-10 w-10" : "h-8 w-8")} />
        <div className="flex-1 space-y-2 pt-0.5">
          <div className="h-3 w-2/5 rounded bg-slate-100" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
          <div className="h-2.5 w-1/4 rounded bg-slate-100" />
        </div>
      </li>
    ))}
  </ul>
);

export const NotificationListError = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-destructive">
      <AlertCircle aria-hidden="true" className="h-5 w-5" />
    </span>
    <div>
      <p className="text-sm font-medium text-foreground">Couldn't load notifications</p>
      <p className="mt-0.5 text-xs text-muted">Check your connection and try again.</p>
    </div>
    <Button variant="outline" size="sm" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export const NotificationListEmpty = ({
  caughtUp,
  title,
  description,
}: {
  /** true when filtered to unread: show the positive "all caught up" state. */
  caughtUp?: boolean;
  title?: string;
  description?: string;
}) => {
  const Icon = caughtUp ? CheckCheck : BellOff;

  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-full",
          caughtUp ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-muted"
        )}
      >
        <Icon aria-hidden="true" className="h-5.5 w-5.5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">
        {title ?? (caughtUp ? "You're all caught up" : "No notifications yet")}
      </p>
      <p className="mt-1 max-w-64 text-xs leading-5 text-muted">
        {description ??
          (caughtUp
            ? "Nothing new needs your attention right now."
            : "Updates about leave, documents and your team will show up here.")}
      </p>
    </div>
  );
};
