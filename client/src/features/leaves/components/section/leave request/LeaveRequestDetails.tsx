import { CalendarDays, CalendarRange, Check, Clock, Loader2, Send, Undo2, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useGetLeaveRequestById } from "@/features/leaves/hooks/useGetLeaveRequestById";
import { useLeaveReview } from "@/features/leaves/hooks/useLeaveReview";
import { useCancelLeaveRequest } from "@/features/leaves/hooks/useCancelLeaveRequest";
import { useAuthStore } from "@/store/auth.store";
import LeaveStatusBadge from "../../shared/LeaveStatusBadge";
import LeaveTypeChip from "../../shared/LeaveTypeChip";
import ReviewButtons from "../../shared/ReviewButtons";
import {
  canReviewRequest,
  daysFromToday,
  formatLeaveDate,
  formatLeaveRange,
  pluralDays,
} from "@/features/leaves/utils/leaveFormat";
import type { ReactNode } from "react";

interface LeaveRequestDetailsProps {
  requestId: string | null;
  open: boolean;
  onClose: () => void;
}

const formatDateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
    <dd className="mt-1 truncate text-sm font-medium text-slate-900">{children}</dd>
  </div>
);

const TimelineItem = ({
  icon,
  tone,
  title,
  meta,
  children,
  last,
}: {
  icon: ReactNode;
  tone: string;
  title: string;
  meta?: string;
  children?: ReactNode;
  last?: boolean;
}) => (
  <li className="relative flex gap-3 pb-5 last:pb-0">
    {!last && <span aria-hidden="true" className="absolute top-8 bottom-0 left-4 w-px bg-slate-200" />}
    <span className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white [&_svg]:size-4 ${tone}`}>
      {icon}
    </span>
    <div className="min-w-0 flex-1 pt-1">
      <p className="text-sm font-medium text-slate-900">{title}</p>
      {meta && <p className="mt-0.5 text-xs text-slate-500">{meta}</p>}
      {children}
    </div>
  </li>
);

const LeaveRequestDetails = ({ requestId, open, onClose }: LeaveRequestDetailsProps) => {
  const { data, isLoading, isError, refetch } = useGetLeaveRequestById(requestId ?? "");
  const request = data?.data;
  const viewer = useAuthStore((state) => state.user);
  const review = useLeaveReview({ onDone: onClose });
  const cancel = useCancelLeaveRequest();

  const isOwn = !!request && request.employee_id === viewer?.id;
  const canReview = !!request && request.status === "pending" && canReviewRequest(viewer, request.employee_id);
  const canCancel =
    !!request &&
    isOwn &&
    (request.status === "pending" || (request.status === "approved" && daysFromToday(request.start_date) > 0));

  const name = request ? `${request.employee.first_name} ${request.employee.last_name}` : "";
  const department = request?.employee.departments?.map((d) => d.name).join(", ");
  const reviewer = request?.approver
    ? `${request.approver.first_name} ${request.approver.last_name}${request.approver.id === request.employee_id ? " (self-reviewed)" : ""}`
    : null;

  const startsIn = request ? daysFromToday(request.start_date) : 0;
  const endsIn = request ? daysFromToday(request.end_date) : 0;
  const when =
    request?.status === "approved"
      ? startsIn > 0
        ? `Starts in ${pluralDays(startsIn)}`
        : endsIn >= 0
          ? "On leave now"
          : "Completed"
      : null;

  return (
    <>
      <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
        <SheetContent className="flex h-full w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-md">
          <SheetHeader className="shrink-0 border-b border-slate-100 px-6 py-4">
            <SheetTitle className="text-base font-semibold">Leave request</SheetTitle>
            <SheetDescription className="text-xs">
              {request ? `Submitted ${formatDateTime(request.created_at)}` : "Details and history"}
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading && (
              <div className="space-y-6 p-6">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            )}

            {isError && (
              <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                <p className="text-sm text-rose-600">Couldn't load this request.</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                >
                  Try again
                </button>
              </div>
            )}

            {request && !isLoading && !isError && (
              <div className="space-y-6 p-6">
                {/* Who */}
                <div className="flex items-center gap-3">
                  <PersonAvatar
                    firstName={request.employee.first_name}
                    lastName={request.employee.last_name}
                    avatarUrl={request.employee.avatar_url}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[request.employee.job_title, department].filter(Boolean).join(" · ") || request.employee.email}
                    </p>
                  </div>
                  <LeaveStatusBadge status={request.status} />
                </div>

                {/* Summary card */}
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between gap-3 bg-slate-50/80 px-4 py-3">
                    <LeaveTypeChip name={request.leaveType.name} />
                    {when && <span className="text-xs font-medium text-slate-600">{when}</span>}
                  </div>
                  <div className="flex items-center gap-4 px-4 py-4">
                    <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#1078A9]/8 text-[#1078A9]">
                      <span className="text-xl leading-none font-bold">{Number(request.total_days)}</span>
                      <span className="mt-0.5 text-[10px] font-medium uppercase">
                        {Number(request.total_days) === 1 ? "day" : "days"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <CalendarRange className="size-4 text-slate-400" />
                        {formatLeaveRange(request.start_date, request.end_date)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Working days only (Mon–Fri) · {request.leaveType.is_paid ? "Paid leave" : "Unpaid leave"}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-4 border-t border-slate-100 px-4 py-4">
                    <Fact label="First day">{formatLeaveDate(request.start_date)}</Fact>
                    <Fact label="Last day">{formatLeaveDate(request.end_date)}</Fact>
                  </dl>
                </div>

                {/* Reason */}
                <div>
                  <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Reason</h3>
                  <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 whitespace-pre-line text-slate-700">
                    {request.reason || <span className="text-slate-400">No reason given.</span>}
                  </p>
                </div>

                {/* History */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">History</h3>
                  <ol>
                    <TimelineItem
                      icon={<Send />}
                      tone="bg-sky-50 text-sky-600"
                      title="Request submitted"
                      meta={`${name} · ${formatDateTime(request.created_at)}`}
                      last={false}
                    />
                    {request.status === "pending" && (
                      <TimelineItem
                        icon={<Clock />}
                        tone="bg-amber-50 text-amber-600"
                        title="Waiting for review"
                        meta="Their manager reviews it, or admin/HR if they have none."
                        last
                      />
                    )}
                    {request.status === "approved" && (
                      <TimelineItem
                        icon={<Check />}
                        tone="bg-emerald-50 text-emerald-600"
                        title="Approved"
                        meta={`${reviewer ?? "Reviewer"} · ${formatDateTime(request.approved_at)}`}
                        last
                      />
                    )}
                    {request.status === "rejected" && (
                      <TimelineItem
                        icon={<X />}
                        tone="bg-rose-50 text-rose-600"
                        title="Declined"
                        meta={`${reviewer ?? "Reviewer"} · ${formatDateTime(request.approved_at)}`}
                        last
                      >
                        {request.rejection_reason && (
                          <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
                            {request.rejection_reason}
                          </p>
                        )}
                      </TimelineItem>
                    )}
                    {request.status === "cancelled" && (
                      <TimelineItem
                        icon={<Undo2 />}
                        tone="bg-slate-100 text-slate-500"
                        title="Cancelled by the employee"
                        meta={formatDateTime(request.updated_at)}
                        last
                      />
                    )}
                  </ol>
                </div>
              </div>
            )}
          </div>

          {/* Footer actions */}
          {request && canReview && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-6 py-4">
              {isOwn && (
                <p className="mb-3 text-xs text-slate-500">
                  This is your own request. If you review it, the other admins and HR are notified.
                </p>
              )}
              <ReviewButtons
                variant="full"
                className="[&>button]:h-10 [&>button]:flex-1 [&>button]:justify-center [&>button]:text-sm"
                busy={review.busyId === request.id}
                onApprove={() => review.approve(request.id)}
                onDecline={() => review.decline(request.id)}
              />
            </div>
          )}
          {request && request.status === "pending" && isOwn && !canReview && (
            <div className="shrink-0 border-t border-slate-100 bg-slate-50 px-6 py-3 text-xs text-slate-600">
              Your manager reviews this request or, if you have none, admin/HR.
            </div>
          )}
          {request && canCancel && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-6 py-4">
              <ConfirmDialog
                tone="warning"
                icon={<CalendarDays />}
                title="Cancel this leave?"
                description={`${request.leaveType.name}, ${formatLeaveRange(request.start_date, request.end_date)}. The ${pluralDays(Number(request.total_days))} go back into your balance${request.status === "approved" ? " and your reviewer is told" : ""}.`}
                confirmLabel="Cancel leave"
                pendingLabel="Cancelling…"
                cancelLabel="Keep it"
                isPending={cancel.isPending}
                onConfirm={() => cancel.mutateAsync(request.id).then(onClose)}
                trigger={
                  <button
                    type="button"
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    {cancel.isPending ? <Loader2 className="size-4 animate-spin" /> : <Undo2 className="size-4" />}
                    {request.status === "approved" ? "Cancel approved leave" : "Withdraw request"}
                  </button>
                }
              />
            </div>
          )}
        </SheetContent>
      </Sheet>
      {review.dialog}
    </>
  );
};

export default LeaveRequestDetails;
