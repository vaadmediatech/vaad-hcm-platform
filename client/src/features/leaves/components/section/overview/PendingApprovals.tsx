import { useState } from "react";
import { CheckCheck, Hourglass } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useGetLeaveRequests } from "@/features/leaves/hooks/useGetLeaveRequests";
import { useLeaveReview } from "@/features/leaves/hooks/useLeaveReview";
import { useAuthStore } from "@/store/auth.store";
import { canReviewRequest, formatLeaveRange, pluralDays, timeAgo } from "@/features/leaves/utils/leaveFormat";
import LeavePanel, { PanelEmpty } from "../../shared/LeavePanel";
import LeaveTypeChip from "../../shared/LeaveTypeChip";
import ReviewButtons from "../../shared/ReviewButtons";
import LeaveRequestDetails from "../leave request/LeaveRequestDetails";

/* The newest pending requests, with approve / decline right on the row. */
const PendingApprovals = ({ onViewAll }: { onViewAll: () => void }) => {
  const viewer = useAuthStore((state) => state.user);
  const review = useLeaveReview();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useGetLeaveRequests({ status: "pending", page: 1, limit: 5 });

  const requests = data?.data ?? [];
  const total = data?.pagination.total ?? 0;

  return (
    <LeavePanel
      title="Needs your review"
      description={total > 0 ? `${total} pending ${total === 1 ? "request" : "requests"}` : "Pending leave requests"}
      icon={<Hourglass />}
      action={
        total > 0 && (
          <button type="button" onClick={onViewAll} className="text-xs font-medium text-[#1078A9] hover:underline">
            Review all
          </button>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-4 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-rose-600">
          Couldn't load pending requests.
          <button type="button" onClick={() => void refetch()} className="font-medium underline">
            Retry
          </button>
        </div>
      ) : requests.length === 0 ? (
        <PanelEmpty icon={<CheckCheck />} title="You're all caught up" description="No leave requests are waiting for review." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {requests.map((request) => {
            const reviewable = canReviewRequest(viewer, request.employee.id);
            return (
              <li
                key={request.id}
                onClick={() => setSelectedId(request.id)}
                className="flex cursor-pointer flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/80 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <PersonAvatar
                    firstName={request.employee.first_name}
                    lastName={request.employee.last_name}
                    avatarUrl={request.employee.avatar_url}
                  />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-900">
                      <span className="truncate">
                        {request.employee.first_name} {request.employee.last_name}
                      </span>
                      <LeaveTypeChip name={request.leaveType.name} />
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {formatLeaveRange(request.start_date, request.end_date)} · {pluralDays(request.total_days)} ·
                      asked {timeAgo(request.created_at)}
                    </p>
                  </div>
                </div>
                {reviewable ? (
                  <ReviewButtons
                    variant="full"
                    busy={review.busyId === request.id}
                    onApprove={() => review.approve(request.id)}
                    onDecline={() => review.decline(request.id)}
                  />
                ) : (
                  <span className="text-xs text-slate-400">Your request</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <LeaveRequestDetails requestId={selectedId} open={selectedId !== null} onClose={() => setSelectedId(null)} />
      {review.dialog}
    </LeavePanel>
  );
};

export default PendingApprovals;
