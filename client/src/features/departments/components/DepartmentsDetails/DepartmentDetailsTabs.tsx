import { cn } from "@/lib/utils";
import { Activity, BarChart3, LayoutGrid, Users, type LucideIcon } from "lucide-react";

export type DepartmentDetailsTab = "overview" | "people" | "activity" | "insights";

interface DepartmentDetailsTabProps {
  activeTab: DepartmentDetailsTab;
  onTabChange: (tab: DepartmentDetailsTab) => void;
  peopleCount?: number;
}

const TABS: Array<{ id: DepartmentDetailsTab; label: string; icon: LucideIcon }> = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "people", label: "People", icon: Users },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "insights", label: "Insights", icon: BarChart3 },
];

/* Sticky underline tabs; the People tab shows the headcount. */
const DepartmentDetailsTabs = ({ activeTab, onTabChange, peopleCount }: DepartmentDetailsTabProps) => (
  <div className="sticky top-0 z-20 -mx-1 border-b border-slate-200 bg-slate-50/90 px-1 backdrop-blur supports-[backdrop-filter]:bg-slate-50/75">
    <div role="tablist" aria-label="Department sections" className="flex gap-6 overflow-x-auto">
      {TABS.map(({ id, label, icon: Icon }) => {
        const selected = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`department-tab-${id}`}
            aria-selected={selected}
            aria-controls={`department-panel-${id}`}
            onClick={() => onTabChange(id)}
            className={cn(
              "relative flex h-12 shrink-0 items-center gap-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full",
              selected ? "text-primary after:bg-primary" : "text-slate-500 after:bg-transparent hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
            {id === "people" && peopleCount !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                  selected ? "bg-primary/10 text-primary" : "bg-slate-200/70 text-slate-600"
                )}
              >
                {peopleCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);

export default DepartmentDetailsTabs;
