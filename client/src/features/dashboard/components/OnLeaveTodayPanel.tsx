import PersonAvatar from "@/components/common/PersonAvatar";
import { useCurrentlyOnLeaves } from "@/features/leaves/hooks/useCurrentlyOnLeaves";
import { formatShortDate } from "@/utils/date";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

interface OnLeaveTodayPanelProps {
  title?: string;
  description?: string;
  className?: string;
}

/* People on approved leave today (scoped by role on the server). */
const OnLeaveTodayPanel = ({
  title = "Out today",
  description = "On approved leave",
  className,
}: OnLeaveTodayPanelProps) => {
  const { data, isLoading, error, refetch } = useCurrentlyOnLeaves();
  const people = data?.data ?? [];

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load who is on leave." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={3} />;
  } else if (people.length === 0) {
    body = <PanelEmpty title="Everyone is in today" description="No one is on approved leave." />;
  } else {
    body = (
      <ul className="-my-2 divide-y divide-border-light">
        {people.map((leave) => (
          <li key={leave.id} className="flex items-center gap-3 py-3">
            <PersonAvatar
              firstName={leave.employee.first_name}
              lastName={leave.employee.last_name}
              avatarUrl={leave.employee.avatar_url}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {leave.employee.first_name} {leave.employee.last_name}
              </p>
              <p className="truncate text-xs text-muted">{leave.leaveType.name}</p>
            </div>
            <p className="shrink-0 text-xs text-muted">
              Until <span className="font-medium text-foreground">{formatShortDate(leave.end_date)}</span>
            </p>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <DashboardPanel
      title={title}
      description={description}
      meta={
        !isLoading && !error ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
            {people.length}
          </span>
        ) : undefined
      }
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default OnLeaveTodayPanel;
