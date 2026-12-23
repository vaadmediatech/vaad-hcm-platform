import { cn } from "@/lib/utils";
import { visibleLeaveTabs, type LeaveTabId } from "./leaveTabs.config";

type Role = string | undefined;

interface LeaveTabsProps {
  role: Role;
  activeTab: LeaveTabId;
  onTabChange: (tab: LeaveTabId) => void;
  /** Shown as a badge on Requests. */
  pendingCount?: number;
}

const LeaveTabs = ({ role, activeTab, onTabChange, pendingCount = 0 }: LeaveTabsProps) => (
  <nav aria-label="Leave sections" className="border-b border-slate-200">
    <div className="-mb-px flex gap-1 overflow-x-auto">
      {visibleLeaveTabs(role).map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition",
              active
                ? "border-[#1078A9] text-[#1078A9]"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            )}
          >
            <Icon className="size-4" />
            {tab.label}
            {tab.id === "requests" && pendingCount > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] leading-none font-semibold text-amber-800 tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </nav>
);

export default LeaveTabs;
