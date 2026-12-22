import { cn } from "@/lib/utils";
import type { TeamStatusBreakdown } from "../types/departments.types";

interface DepartmentStatusBarProps {
  stats: TeamStatusBreakdown;
  size?: "sm" | "lg";
}

const SEGMENTS = [
  { key: "active", label: "Working", swatch: "bg-emerald-500" },
  { key: "onLeave", label: "On leave today", swatch: "bg-amber-400" },
  { key: "inactive", label: "Inactive or other", swatch: "bg-slate-300" },
] as const;

/* One stacked bar of who is working, on leave or inactive, with a labelled legend. */
const DepartmentStatusBar = ({ stats, size = "sm" }: DepartmentStatusBarProps) => {
  const shown = SEGMENTS.filter((segment) => stats[segment.key].count > 0);

  return (
    <div>
      <div
        role="img"
        aria-label={SEGMENTS.map((s) => `${s.label}: ${stats[s.key].count}`).join(", ")}
        className={cn("flex w-full gap-0.5 overflow-hidden rounded-full bg-slate-100", size === "lg" ? "h-3" : "h-2")}
      >
        {shown.map((segment) => (
          <div
            key={segment.key}
            className={cn("h-full first:rounded-l-full last:rounded-r-full", segment.swatch)}
            style={{ width: `${(stats[segment.key].count / Math.max(1, stats.total)) * 100}%` }}
          />
        ))}
      </div>

      <dl className={cn("mt-3 grid gap-2", size === "lg" ? "sm:grid-cols-3" : "")}>
        {SEGMENTS.map((segment) => (
          <div key={segment.key} className="flex items-center justify-between gap-3 text-sm">
            <dt className="flex items-center gap-2 text-slate-600">
              <span className={cn("h-2.5 w-2.5 rounded-sm", segment.swatch)} aria-hidden="true" />
              {segment.label}
            </dt>
            <dd className="tabular-nums text-foreground">
              <span className="font-semibold">{stats[segment.key].count}</span>
              <span className="ml-1 text-xs text-slate-400">{stats[segment.key].percentage}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default DepartmentStatusBar;
