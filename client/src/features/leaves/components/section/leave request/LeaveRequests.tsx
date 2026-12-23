import { useState } from "react";
import { ChevronLeft, ChevronRight, Inbox, Search, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useGetLeaveRequests } from "@/features/leaves/hooks/useGetLeaveRequests";
import { useGetLeaveTypes } from "@/features/leaves/hooks/useGetLeaveType";
import { useLeaveReview } from "@/features/leaves/hooks/useLeaveReview";
import { useAuthStore } from "@/store/auth.store";
import type { LeaveRequest, LeaveRequestCounts } from "@/features/leaves/types/leave.types";
import {
  canReviewRequest,
  formatLeaveRange,
  pluralDays,
  timeAgo,
} from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";
import LeaveStatusBadge from "../../shared/LeaveStatusBadge";
import LeaveTypeChip from "../../shared/LeaveTypeChip";
import ReviewButtons from "../../shared/ReviewButtons";
import { PanelEmpty } from "../../shared/LeavePanel";
import LeaveRequestDetails from "./LeaveRequestDetails";

type StatusTab = keyof LeaveRequestCounts;

const STATUS_TABS: { id: StatusTab; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Declined" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

const PAGE_SIZE = 10;

interface LeaveRequestsProps {
  /** Start on this status tab (e.g. from the overview's "Review all"). */
  initialStatus?: StatusTab;
}

const LeaveRequests = ({ initialStatus = "pending" }: LeaveRequestsProps) => {
  const viewer = useAuthStore((state) => state.user);
  const [status, setStatus] = useState<StatusTab>(initialStatus);
  const [search, setSearch] = useState("");
  const [leaveType, setLeaveType] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const { data: typesData } = useGetLeaveTypes();
  const review = useLeaveReview();

  const { data, isLoading, isError, isFetching, refetch } = useGetLeaveRequests({
    search: debouncedSearch || undefined,
    status: status === "all" ? undefined : status,
    leave_type_id: leaveType === "all" ? undefined : leaveType,
    page,
    limit: PAGE_SIZE,
  });

  const requests = data?.data ?? [];
  const counts = data?.counts;
  const pagination = data?.pagination;
  const filtered = debouncedSearch !== "" || leaveType !== "all";

  const changeStatus = (next: StatusTab) => {
    setStatus(next);
    setPage(1);
  };

  const rowActions = (request: LeaveRequest) =>
    request.status === "pending" && canReviewRequest(viewer, request.employee.id) ? (
      <ReviewButtons
        busy={review.busyId === request.id}
        onApprove={() => review.approve(request.id)}
        onDecline={() => review.decline(request.id)}
      />
    ) : request.status === "pending" ? (
      <span className="text-xs text-slate-400" title="Your own request is reviewed by your manager, or admin/HR">
        Awaiting review
      </span>
    ) : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-3">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.id;
          const count = counts?.[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => changeStatus(tab.id)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 rounded-t-lg px-3 pt-1.5 pb-3 text-sm font-medium transition",
                active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
              )}
            >
              {tab.label}
              {count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums",
                    active
                      ? tab.id === "pending" && count > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {count}
                </span>
              )}
              {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#1078A9]" />}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-8 pl-9 text-sm outline-none placeholder:text-slate-400 focus:border-[#1078A9] focus:ring-2 focus:ring-[#1078A9]/15"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <select
          value={leaveType}
          onChange={(event) => {
            setLeaveType(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by leave type"
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#1078A9] focus:ring-2 focus:ring-[#1078A9]/15 sm:w-48"
        >
          <option value="all">All leave types</option>
          {(typesData?.data ?? []).map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-4">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
          <p className="text-sm text-rose-600">Couldn't load leave requests.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <PanelEmpty
          icon={<Inbox />}
          title={
            filtered
              ? "No requests match your filters"
              : status === "pending"
                ? "You're all caught up"
                : "No requests here yet"
          }
          description={
            filtered
              ? "Try a different name or leave type."
              : status === "pending"
                ? "There are no leave requests waiting for review."
                : "Requests will show up here as people submit them."
          }
        />
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-60")}>
          {/* Desktop table */}
          <table className="hidden w-full text-sm md:table">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-left text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <th className="px-5 py-2.5 font-semibold">Employee</th>
                <th className="px-3 py-2.5 font-semibold">Leave</th>
                <th className="px-3 py-2.5 font-semibold">Dates</th>
                <th className="hidden px-3 py-2.5 font-semibold xl:table-cell">Submitted</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((request) => (
                <tr
                  key={request.id}
                  onClick={() => setSelectedId(request.id)}
                  className="group cursor-pointer transition hover:bg-slate-50/80"
                >
                  <td className="px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <PersonAvatar
                        firstName={request.employee.first_name}
                        lastName={request.employee.last_name}
                        avatarUrl={request.employee.avatar_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">
                          {request.employee.first_name} {request.employee.last_name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {request.employee.job_title || request.employee.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <LeaveTypeChip name={request.leaveType.name} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <p className="font-medium text-slate-800">{formatLeaveRange(request.start_date, request.end_date)}</p>
                    <p className="text-xs text-slate-500">{pluralDays(request.total_days)}</p>
                  </td>
                  <td className="hidden px-3 py-3 text-xs whitespace-nowrap text-slate-500 xl:table-cell">
                    {timeAgo(request.created_at)}
                  </td>
                  <td className="px-3 py-3">
                    <LeaveStatusBadge status={request.status} />
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end">{rowActions(request)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {requests.map((request) => (
              <li key={request.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(request.id)}
                  onKeyDown={(event) => event.key === "Enter" && setSelectedId(request.id)}
                  className="flex w-full cursor-pointer items-start gap-3 px-4 py-4 text-left transition hover:bg-slate-50"
                >
                  <PersonAvatar
                    firstName={request.employee.first_name}
                    lastName={request.employee.last_name}
                    avatarUrl={request.employee.avatar_url}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {request.employee.first_name} {request.employee.last_name}
                      </p>
                      <LeaveStatusBadge status={request.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {request.leaveType.name} · {formatLeaveRange(request.start_date, request.end_date)} ·{" "}
                      {pluralDays(request.total_days)}
                    </p>
                    {request.status === "pending" && canReviewRequest(viewer, request.employee.id) && (
                      <ReviewButtons
                        variant="full"
                        className="mt-3"
                        busy={review.busyId === request.id}
                        onApprove={() => review.approve(request.id)}
                        onDecline={() => review.decline(request.id)}
                      />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {(pagination.page - 1) * pagination.limit + 1}–
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="px-2 tabular-nums">
              Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      <LeaveRequestDetails requestId={selectedId} open={selectedId !== null} onClose={() => setSelectedId(null)} />
      {review.dialog}
    </section>
  );
};

export default LeaveRequests;
