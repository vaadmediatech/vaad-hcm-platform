import { useState } from "react";
import { History, Inbox } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useRecentLeaveRequests } from "@/features/leaves/hooks/useRecentLeaves";
import { formatLeaveRange, pluralDays, timeAgo } from "@/features/leaves/utils/leaveFormat";
import LeavePanel, { PanelEmpty } from "../../shared/LeavePanel";
import LeaveStatusBadge from "../../shared/LeaveStatusBadge";
import LeaveRequestDetails from "../leave request/LeaveRequestDetails";

/* The latest submissions, whatever their status. Click a row for the full request. */
const RecentLeavesRequest = ({ onViewAll }: { onViewAll?: () => void }) => {
  const { data, isLoading, isError, refetch } = useRecentLeaveRequests();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const requests = data?.data ?? [];

  return (
    <LeavePanel
      title="Recent requests"
      description="The latest submissions"
      icon={<History />}
      action={
        onViewAll && (
          <button type="button" onClick={onViewAll} className="text-xs font-medium text-[#1078A9] hover:underline">
            View all
          </button>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-4 p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-3.5 flex-1" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-rose-600">
          Couldn't load.
          <button type="button" onClick={() => void refetch()} className="font-medium underline">
            Retry
          </button>
        </div>
      ) : requests.length === 0 ? (
        <PanelEmpty icon={<Inbox />} title="No requests yet" description="New leave requests will appear here." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {requests.map((request) => (
            <li key={request.id}>
              <button
                type="button"
                onClick={() => setSelectedId(request.id)}
                className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50/80"
              >
                <PersonAvatar
                  firstName={request.employee.first_name}
                  lastName={request.employee.last_name}
                  avatarUrl={request.employee.avatar_url}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-700">
                    <span className="font-medium text-slate-900">
                      {request.employee.first_name} {request.employee.last_name}
                    </span>{" "}
                    asked for {pluralDays(request.total_days)} of {request.leaveType.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {formatLeaveRange(request.start_date, request.end_date)} · {timeAgo(request.created_at)}
                  </p>
                </div>
                <LeaveStatusBadge status={request.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <LeaveRequestDetails requestId={selectedId} open={selectedId !== null} onClose={() => setSelectedId(null)} />
    </LeavePanel>
  );
};

export default RecentLeavesRequest;
