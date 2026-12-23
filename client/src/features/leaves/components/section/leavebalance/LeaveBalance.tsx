import { useState } from "react";
import { ChevronLeft, ChevronRight, Search, Users, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useGetAllLeaveBalances } from "@/features/leaves/hooks/useGetLeaveBalance";
import { useGetLeaveTypes } from "@/features/leaves/hooks/useGetLeaveType";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { useAuthStore } from "@/store/auth.store";
import type { LeaveBalanceTypeRow } from "@/features/leaves/types/leave.types";
import { typeColour } from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";
import { PanelEmpty } from "../../shared/LeavePanel";

const PAGE_SIZE = 10;

/* One leave type: remaining / allowance, with used (solid) and booked (light) in the bar. */
const TypeBar = ({ row }: { row: LeaveBalanceTypeRow }) => {
  const total = Math.max(row.entitled, 1);
  const colour = typeColour(row.name).bar;
  return (
    <div className="min-w-0" title={`${row.name}: ${row.used} used, ${row.pending} booked, ${row.remaining} left of ${row.entitled}`}>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="truncate text-slate-600">{row.name}</span>
        <span className="shrink-0 text-slate-500 tabular-nums">
          <span className="font-semibold text-slate-900">{row.remaining}</span>/{row.entitled}
        </span>
      </div>
      <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={cn("h-full", colour)} style={{ width: `${Math.min(row.used / total, 1) * 100}%` }} />
        <div className={cn("h-full opacity-35", colour)} style={{ width: `${Math.min(row.pending / total, 1) * 100}%` }} />
      </div>
    </div>
  );
};

const LeaveBalances = () => {
  const user = useAuthStore((state) => state.user);
  const isManager = user?.role === "manager";
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [leaveType, setLeaveType] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { data: typesData } = useGetLeaveTypes();
  const { data: departments } = useDepartments({ enabled: !isManager });
  const { data, isLoading, isError, isFetching, refetch } = useGetAllLeaveBalances({
    search: debouncedSearch || undefined,
    departmentId: department === "all" ? undefined : department,
    leaveTypeId: leaveType === "all" ? undefined : leaveType,
    page,
    limit: PAGE_SIZE,
  });

  const rows = data?.data ?? [];
  const pagination = data?.pagination;
  const filtered = debouncedSearch !== "" || department !== "all" || leaveType !== "all";
  const year = new Date().getFullYear();

  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{isManager ? "Your team's balances" : "Leave balances"}</h2>
          <p className="text-xs text-slate-500">
            {year} allowance per person · solid = used, light = booked
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => resetPage(setSearch)(event.target.value)}
              placeholder="Search people"
              className="h-9 w-full rounded-lg border border-slate-200 pr-8 pl-9 text-sm outline-none placeholder:text-slate-400 focus:border-[#1078A9] focus:ring-2 focus:ring-[#1078A9]/15 sm:w-56"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {!isManager && (
            <select
              value={department}
              onChange={(event) => resetPage(setDepartment)(event.target.value)}
              aria-label="Filter by department"
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#1078A9] sm:w-44"
            >
              <option value="all">All departments</option>
              {(departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={leaveType}
            onChange={(event) => resetPage(setLeaveType)(event.target.value)}
            aria-label="Filter by leave type"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#1078A9] sm:w-44"
          >
            <option value="all">All leave types</option>
            {(typesData?.data ?? []).map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-5 py-4">
              <Skeleton className="size-9 rounded-full" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="ml-auto h-4 w-64" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
          <p className="text-sm text-rose-600">Couldn't load leave balances.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <PanelEmpty
          icon={<Users />}
          title={filtered ? "No one matches your filters" : isManager ? "No direct reports yet" : "No balances yet"}
          description={
            filtered
              ? "Try a different name, department or leave type."
              : "Balances appear once people and leave types are set up."
          }
        />
      ) : (
        <ul className={cn("divide-y divide-slate-100 transition-opacity", isFetching && "opacity-60")}>
          {rows.map((row) => {
            const departmentsText = row.employee.departments.map((d) => d.department.name).join(", ");
            const usedShare = row.total_entitled > 0 ? Math.round(((row.total_used + row.total_pending) / row.total_entitled) * 100) : 0;
            return (
              <li key={row.employee.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_6rem] lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <PersonAvatar
                    firstName={row.employee.first_name}
                    lastName={row.employee.last_name}
                    avatarUrl={row.employee.avatar_url}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {row.employee.first_name} {row.employee.last_name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{departmentsText || "No department"}</p>
                  </div>
                </div>
                <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                  {row.balances.map((b) => (
                    <TypeBar key={b.leave_type_id} row={b} />
                  ))}
                </div>
                <div className="flex items-baseline gap-1 lg:flex-col lg:items-end lg:gap-0">
                  <span className="text-xl font-bold text-slate-900 tabular-nums">{row.total_remaining}</span>
                  <span className="text-[11px] text-slate-500">days left · {usedShare}% taken</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {pagination.total} {pagination.total === 1 ? "person" : "people"}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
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
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default LeaveBalances;
