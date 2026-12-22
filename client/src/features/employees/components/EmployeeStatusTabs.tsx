import { cn } from "@/lib/utils";
import { STATUS_TABS } from "../hooks/useEmployeeStatusCounts";

interface EmployeeStatusTabsProps {
  value: string;
  onChange: (status: string) => void;
  counts: Record<string, number | undefined>;
}

/* Status dot colours; always shown beside the status name, never alone. */
const DOT: Record<string, string> = {
  all: "bg-primary",
  active: "bg-success",
  unconfirmed: "bg-info",
  inactive: "bg-slate-400",
  resigned: "bg-orange-400",
  terminated: "bg-destructive",
  dismissed: "bg-red-700",
};

/*
 * One-click status filter with live head-counts for the current search and
 * department. Exit statuses with no one in them are hidden to keep the bar
 * short; the selected tab always shows. Wraps instead of scrolling.
 */
const EmployeeStatusTabs = ({ value, onChange, counts }: EmployeeStatusTabsProps) => {
  const tabs = STATUS_TABS.filter(
    (tab) =>
      tab.value === value ||
      ["all", "active", "unconfirmed", "inactive"].includes(tab.value) ||
      (counts[tab.value] ?? 0) > 0
  );

  return (
    <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
      {tabs.map((tab) => {
        const selected = tab.value === value;
        const count = counts[tab.value];

        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(tab.value)}
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              selected
                ? "border-secondary bg-secondary text-white"
                : "border-border bg-surface text-foreground hover:border-slate-300 hover:bg-slate-50"
            )}
          >
            <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", DOT[tab.value])} />
            <span className="font-medium">{tab.label}</span>
            <span
              className={cn(
                "min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums",
                selected ? "bg-white/15 text-white" : "bg-slate-100 text-muted"
              )}
            >
              {count === undefined ? "–" : count.toLocaleString("en-US")}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default EmployeeStatusTabs;
