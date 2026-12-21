import PersonAvatar from "@/components/common/PersonAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import { useRecentLeaveRequests } from "@/features/leaves/hooks/useRecentLeaves";
import { formatDateRange } from "@/utils/date";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

interface LeaveRequestsPanelProps {
  title?: string;
  description?: string;
  viewAllHref: string;
  /** Show who made each request. Off for an employee's own requests. */
  showEmployee?: boolean;
  className?: string;
}

const dayLabel = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

/* The latest leave requests the signed-in user may see (scoped by role on the server). */
const LeaveRequestsPanel = ({
  title = "Recent leave requests",
  description = "Latest submissions",
  viewAllHref,
  showEmployee = true,
  className,
}: LeaveRequestsPanelProps) => {
  const { data, isLoading, error, refetch } = useRecentLeaveRequests();
  const requests = data?.data ?? [];

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load leave requests." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={5} />;
  } else if (requests.length === 0) {
    body = <PanelEmpty title="No leave requests" description="New requests will appear here." />;
  } else {
    body = (
      <ul className="-my-2 divide-y divide-border-light">
        {requests.map((request) => {
          const name = `${request.employee.first_name} ${request.employee.last_name}`;

          return (
            <li key={request.id} className="flex items-center gap-3 py-3">
              {showEmployee && (
                <PersonAvatar
                  firstName={request.employee.first_name}
                  lastName={request.employee.last_name}
                  avatarUrl={request.employee.avatar_url}
                  size="sm"
                />
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {showEmployee ? name : request.leaveType.name}
                </p>
                <p className="truncate text-xs text-muted">
                  {showEmployee && <>{request.leaveType.name} · </>}
                  {formatDateRange(request.start_date, request.end_date)} · {dayLabel(request.total_days)}
                </p>
              </div>

              <StatusBadge status={request.status} />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <DashboardPanel
      title={title}
      description={description}
      action={{ label: "View all", to: viewAllHref }}
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default LeaveRequestsPanel;
