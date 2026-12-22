import PersonAvatar from "@/components/common/PersonAvatar";
import EmploymentTypeBadge from "@/features/employees/components/EmploymentTypeBadge";
import { useContractsEnding } from "@/features/employees/hooks/useContractsEnding";
import { relativeDays, termUrgency } from "@/features/employees/utils/contractTerm";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/utils/date";
import { AlertTriangle, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

const WINDOW_DAYS = 60;
const MAX_ROWS = 6;

interface ContractsEndingPanelProps {
  className?: string;
}

/* Contract and intern staff whose end date is within 60 days, or already past but still active. */
const ContractsEndingPanel = ({ className }: ContractsEndingPanelProps) => {
  const { data = [], isLoading, error, refetch } = useContractsEnding(WINDOW_DAYS);
  const overdue = data.filter((item) => item.days_left < 0).length;

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load contract end dates." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={3} />;
  } else if (data.length === 0) {
    body = (
      <PanelEmpty
        title="Nothing ending soon"
        description={`No contracts or internships end in the next ${WINDOW_DAYS} days.`}
      />
    );
  } else {
    body = (
      <ul className="-my-2 divide-y divide-border-light">
        {data.slice(0, MAX_ROWS).map((item) => {
          const urgency = termUrgency(item.days_left);
          const Icon = urgency === "overdue" ? AlertTriangle : Clock;
          return (
            <li key={item.id}>
              <Link
                to={`/employees/${item.id}`}
                className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PersonAvatar
                  firstName={item.first_name}
                  lastName={item.last_name}
                  avatarUrl={item.avatar_url}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-foreground">
                      {item.first_name} {item.last_name}
                    </span>
                    <EmploymentTypeBadge type={item.employment_type} />
                  </p>
                  <p className="truncate text-xs text-muted">{item.job_title || "No job title"}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={cn(
                      "flex items-center justify-end gap-1 text-xs font-medium",
                      urgency === "overdue" && "text-red-700",
                      urgency === "warning" && "text-amber-700",
                      urgency === "neutral" && "text-muted"
                    )}
                  >
                    <Icon aria-hidden="true" className="h-3 w-3" />
                    {item.days_left >= 0 ? `Ends ${relativeDays(item.days_left)}` : `Ended ${relativeDays(item.days_left)}`}
                  </p>
                  <p className="text-xs text-muted-light">{formatShortDate(item.contract_end_date)}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <DashboardPanel
      title="Contracts ending soon"
      description={overdue > 0 ? `${overdue} past their end date` : `Next ${WINDOW_DAYS} days`}
      meta={
        !isLoading && !error ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
            {data.length}
          </span>
        ) : undefined
      }
      action={data.length > MAX_ROWS ? { label: "View all", to: "/employees?type=contract" } : undefined}
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default ContractsEndingPanel;
