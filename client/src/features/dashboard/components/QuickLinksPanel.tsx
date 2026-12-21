import { quickActions } from "@/components/constant/quick-actions";
import { useAuthStore } from "@/store/auth.store";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardPanel from "./DashboardPanel";

/* Shortcuts for the user's role, from the same list as the header's Quick Action menu. */
const QuickLinksPanel = ({ className }: { className?: string }) => {
  const role = useAuthStore((state) => state.user?.role);
  if (!role) return null;

  return (
    <DashboardPanel title="Shortcuts" className={className} bodyClassName="p-2">
      <ul>
        {quickActions[role].map((action) => {
          const Icon = action.icon;

          return (
            <li key={action.label}>
              <Link
                to={action.path}
                className="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light text-primary">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <span className="flex-1 text-sm font-medium text-foreground">{action.label}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="h-4 w-4 text-muted-light transition-colors group-hover:text-primary"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </DashboardPanel>
  );
};

export default QuickLinksPanel;
