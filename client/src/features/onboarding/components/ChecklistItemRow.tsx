import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, ExternalLink, Loader2, ScrollText, Undo2 } from "lucide-react";
import type { ChecklistItem } from "../types/onboarding.types";
import { STATUS_META, TYPE_META, formatDateTime, minutesLabel } from "../utils/onboardingDisplay";

interface ChecklistItemRowProps {
  item: ChecklistItem;
  index: number;
  /** HR/manager view: no actions, shows when things happened. */
  readOnly?: boolean;
  /** Completed runs can't be changed. */
  locked?: boolean;
  busy?: "complete" | "undo" | null;
  /** Hide the status chip and step marker state (library browsing, nothing tracked). */
  untracked?: boolean;
  onOpen?: () => void;
  onComplete?: () => void;
  onUndo?: () => void;
  onSignOff?: () => void;
}

/* One material in a checklist: what it is, where you are with it, and what to do next. */
const ChecklistItemRow = ({
  item,
  index,
  readOnly,
  locked,
  busy,
  untracked,
  onOpen,
  onComplete,
  onUndo,
  onSignOff,
}: ChecklistItemRowProps) => {
  const { material, status } = item;
  const type = TYPE_META[material.type] ?? TYPE_META.DOCUMENT;
  const TypeIcon = type.icon;
  const done = status === "completed" || status === "signed";
  const statusMeta = STATUS_META[status];

  const meta = [
    type.label,
    material.estimatedMinutes ? minutesLabel(material.estimatedMinutes) : null,
    material.isRequired ? null : "Optional",
  ].filter(Boolean);

  return (
    <li className={cn("flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center", done && "bg-slate-50/60")}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {/* Step marker */}
        <span
          className={cn(
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
            done ? "bg-emerald-500 text-white" : status === "opened" ? "border-2 border-amber-400 text-amber-700" : "border border-slate-300 text-slate-500"
          )}
          aria-hidden="true"
        >
          {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
        </span>

        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", type.tile)} aria-hidden="true">
          <TypeIcon className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h4 className={cn("text-sm font-semibold text-foreground", done && "text-slate-600")}>{material.title}</h4>
            {material.requiresAcknowledgement && (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                <ScrollText className="h-3 w-3" aria-hidden="true" />
                Sign-off
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{meta.join(" · ")}</p>
          {material.description && <p className="mt-1 line-clamp-2 text-[13px] text-slate-600">{material.description}</p>}
          {status === "signed" && item.acknowledgedName && (
            <p className="mt-1 text-xs text-emerald-700">
              Signed by {item.acknowledgedName} on {formatDateTime(item.acknowledgedAt)}
            </p>
          )}
          {readOnly && status !== "signed" && (item.completedAt || item.openedAt) && (
            <p className="mt-1 text-xs text-slate-500">
              {item.completedAt ? `Done ${formatDateTime(item.completedAt)}` : `Opened ${formatDateTime(item.openedAt)}`}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 pl-10 sm:pl-0">
        {!untracked && (
          <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-medium", statusMeta.className)}>{statusMeta.label}</span>
        )}

        {onOpen && (
          <Button type="button" variant="outline" size="sm" onClick={onOpen} className="gap-1.5">
            {material.source === "PAGE" ? "Read" : "Open"}
            {material.source !== "PAGE" && <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
          </Button>
        )}

        {!readOnly && !locked && !done && material.requiresAcknowledgement && onSignOff && (
          <Button type="button" size="sm" onClick={onSignOff} className="gap-1.5">
            <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
            Sign off
          </Button>
        )}

        {!readOnly && !locked && !done && !material.requiresAcknowledgement && onComplete && (
          <Button type="button" size="sm" onClick={onComplete} disabled={busy === "complete"} className="gap-1.5">
            {busy === "complete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Mark as done
          </Button>
        )}

        {!readOnly && !locked && status === "completed" && onUndo && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onUndo}
            disabled={busy === "undo"}
            className="gap-1.5 text-slate-500"
            aria-label={`Mark ${material.title} as not done`}
          >
            {busy === "undo" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />}
            Undo
          </Button>
        )}
      </div>
    </li>
  );
};

export default ChecklistItemRow;
