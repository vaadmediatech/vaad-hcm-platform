import { cn } from "@/lib/utils";
import { Check, Loader2, X } from "lucide-react";

interface ReviewButtonsProps {
  onApprove: () => void;
  onDecline: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** "icon" for dense rows, "full" for labelled buttons. */
  variant?: "icon" | "full";
  className?: string;
}

/* Approve / decline pair. Clicks don't bubble, so they work inside clickable rows. */
const ReviewButtons = ({ onApprove, onDecline, busy, disabled, variant = "icon", className }: ReviewButtonsProps) => {
  const stop = (fn: () => void) => (event: React.MouseEvent) => {
    event.stopPropagation();
    fn();
  };

  if (variant === "full") {
    return (
      <div className={cn("flex gap-2", className)}>
        <button
          type="button"
          onClick={stop(onDecline)}
          disabled={disabled || busy}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
        >
          <X className="size-3.5" />
          Decline
        </button>
        <button
          type="button"
          onClick={stop(onApprove)}
          disabled={disabled || busy}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          Approve
        </button>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        title="Decline"
        aria-label="Decline request"
        onClick={stop(onDecline)}
        disabled={disabled || busy}
        className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
      >
        <X className="size-4" />
      </button>
      <button
        type="button"
        title="Approve"
        aria-label="Approve request"
        onClick={stop(onApprove)}
        disabled={disabled || busy}
        className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
      </button>
    </div>
  );
};

export default ReviewButtons;
