import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth.store";
import { formatCurrentDate, getGreeting } from "@/utils/date";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface DashboardHeaderProps {
  /** What this dashboard covers, e.g. "Organisation overview". */
  subtitle: string;
  primaryAction?: { label: string; to: string; icon: LucideIcon };
}

const DashboardHeader = ({ subtitle, primaryAction }: DashboardHeaderProps) => {
  const firstName = useAuthStore((state) => state.user?.first_name);
  const ActionIcon = primaryAction?.icon;

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{formatCurrentDate()}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
          {getGreeting()}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
      </div>

      {primaryAction && ActionIcon && (
        <Button asChild className="h-9 gap-2 self-start px-3.5 sm:self-auto">
          <Link to={primaryAction.to}>
            <ActionIcon aria-hidden="true" className="h-4 w-4" />
            {primaryAction.label}
          </Link>
        </Button>
      )}
    </header>
  );
};

export default DashboardHeader;
