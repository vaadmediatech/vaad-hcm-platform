import { cn } from "@/lib/utils";
import { FileText, GraduationCap, LayoutDashboard, Wallet } from "lucide-react";

export type EmployeeDetailsTab = "overview" | "documents" | "salary" | "onboarding";

interface EmployeeDetailsTabsProps {
  activeTab: EmployeeDetailsTab;
  onTabChange: (tab: EmployeeDetailsTab) => void;
}

const tabs = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  { id: "documents" as const, label: "Documents", icon: FileText },
  { id: "salary" as const, label: "Compensation", icon: Wallet },
  { id: "onboarding" as const, label: "Onboarding", icon: GraduationCap },
];

/* Underlined tab bar that sticks under the top bar while the profile scrolls. */
const EmployeeDetailsTabs = ({ activeTab, onTabChange }: EmployeeDetailsTabsProps) => (
  <div className="sticky top-0 z-20 -mx-1 bg-background/90 px-1 backdrop-blur supports-backdrop-filter:bg-background/75">
    <div
      role="tablist"
      aria-label="Profile sections"
      className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none]"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const selected = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`profile-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`profile-panel-${tab.id}`}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              selected
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:border-slate-300 hover:text-foreground"
            )}
          >
            <Icon aria-hidden="true" className="h-4 w-4" />
            {tab.label}
          </button>
        );
      })}
    </div>
  </div>
);

export default EmployeeDetailsTabs;
