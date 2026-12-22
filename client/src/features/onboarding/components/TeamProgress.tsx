import ErrorState from "@/components/common/ErrorState";
import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { inputClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { cn } from "@/lib/utils";
import { AlertTriangle, CalendarClock, CheckCircle2, ChevronRight, Hourglass, Rocket, Search, TrendingUp } from "lucide-react";
import { useDeferredValue, useState, type ReactNode } from "react";
import { useOnboardingAssignments } from "../hooks/useOnboarding";
import type { AssignmentFilter, OnboardingAssignmentRow } from "../types/onboarding.types";
import { dueLabel, formatDate, formatDateTime } from "../utils/onboardingDisplay";
import StartOnboardingDialog from "./StartOnboardingDialog";

interface TeamProgressProps {
  canManage: boolean;
  onSelect: (employeeId: string) => void;
}

const FILTERS: Array<{ id: AssignmentFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "in_progress", label: "In progress" },
  { id: "overdue", label: "Overdue" },
  { id: "completed", label: "Completed" },
];

const Tile = ({ icon, label, value, hint, tone }: { icon: ReactNode; label: string; value: ReactNode; hint: string; tone: string }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
      <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", tone)} aria-hidden="true">
        {icon}
      </span>
      {label}
    </div>
    <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
    <p className="mt-0.5 text-xs text-slate-500">{hint}</p>
  </div>
);

const Row = ({ row, onSelect }: { row: OnboardingAssignmentRow; onSelect: () => void }) => {
  const finished = row.status === "COMPLETED";
  const barTone = finished ? "bg-emerald-500" : row.overdue ? "bg-red-500" : "bg-primary";

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto]"
      >
        <PersonAvatar firstName={row.employee.first_name} lastName={row.employee.last_name} avatarUrl={row.employee.avatar_url} size="md" />

        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-foreground">
            {row.employee.first_name} {row.employee.last_name}
          </span>
          <span className="block truncate text-xs text-slate-500">
            {[row.employee.job_title, row.employee.departments.map((d) => d.name).join(", ")].filter(Boolean).join(" · ") || "—"}
          </span>
        </span>

        {/* Progress */}
        <span className="col-span-3 col-start-1 row-start-2 min-w-0 md:col-span-1 md:col-start-auto md:row-start-auto">
          <span className="flex items-center justify-between text-xs">
            <span className="font-medium tabular-nums text-foreground">{row.percent}%</span>
            <span className="tabular-nums text-slate-500">
              {row.done}/{row.total}
            </span>
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <span className={cn("block h-full rounded-full transition-[width]", barTone)} style={{ width: `${row.percent}%` }} />
          </span>
        </span>

        {/* Timing */}
        <span className="hidden min-w-0 md:block">
          {finished ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Completed {formatDate(row.completedAt)}
            </span>
          ) : (
            <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", row.overdue ? "text-red-700" : row.daysLeft <= 3 ? "text-amber-800" : "text-slate-600")}>
              {row.overdue ? <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> : <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />}
              {dueLabel(row.daysLeft)}
            </span>
          )}
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {row.lastActivityAt ? `Active ${formatDateTime(row.lastActivityAt)}` : "Not started yet"}
          </span>
        </span>

        <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
      </button>
    </li>
  );
};

/* Everyone onboarding (admin/HR) or the manager's direct reports. */
const TeamProgress = ({ canManage, onSelect }: TeamProgressProps) => {
  const [filter, setFilter] = useState<AssignmentFilter>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [starting, setStarting] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } = useOnboardingAssignments(filter, deferredSearch);
  const summary = data?.summary;
  const rows = data?.items ?? [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Hourglass className="h-4 w-4" />} tone="bg-primary/10 text-primary" label="In progress" value={summary?.inProgress ?? "—"} hint={`${summary?.dueThisWeek ?? 0} due this week`} />
        <Tile icon={<AlertTriangle className="h-4 w-4" />} tone="bg-red-50 text-red-600" label="Overdue" value={summary?.overdue ?? "—"} hint="Past their due date" />
        <Tile icon={<CheckCircle2 className="h-4 w-4" />} tone="bg-emerald-50 text-emerald-600" label="Completed" value={summary?.completed ?? "—"} hint="Finished every required item" />
        <Tile icon={<TrendingUp className="h-4 w-4" />} tone="bg-amber-50 text-amber-700" label="Average progress" value={summary ? `${summary.averagePercent}%` : "—"} hint="Of people still onboarding" />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div role="tablist" aria-label="Filter by status" className="flex gap-1 rounded-lg bg-slate-100 p-1">
            {FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={filter === option.id}
                onClick={() => setFilter(option.id)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === option.id ? "bg-white text-foreground shadow-xs" : "text-slate-600 hover:text-foreground"
                )}
              >
                {option.label}
                {option.id === "overdue" && summary?.overdue ? (
                  <span className="ml-1.5 rounded-full bg-red-100 px-1.5 text-[10px] font-semibold text-red-700">{summary.overdue}</span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="relative flex-1 lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people"
              aria-label="Search people"
              className={cn(inputClass, "h-9 pl-9")}
            />
          </div>

          {canManage && (
            <Button type="button" className="gap-2 lg:ml-auto" onClick={() => setStarting(true)}>
              <Rocket className="h-4 w-4" aria-hidden="true" />
              Start onboarding
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState message="Couldn't load onboarding progress." onRetry={() => refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-foreground">
              {deferredSearch || filter !== "all" ? "No one matches these filters" : "No one is onboarding yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {deferredSearch || filter !== "all"
                ? "Try another filter or search."
                : canManage
                  ? "New employees start automatically when you add them. You can also start onboarding for existing staff."
                  : "When someone in your team starts onboarding, you'll see their progress here."}
            </p>
          </div>
        ) : (
          <ul className={cn("divide-y divide-slate-100 transition-opacity", isFetching && "opacity-70")}>
            {rows.map((row) => (
              <Row key={row.id} row={row} onSelect={() => onSelect(row.employee.id)} />
            ))}
          </ul>
        )}
      </div>

      {starting && <StartOnboardingDialog open onOpenChange={setStarting} />}
    </div>
  );
};

export default TeamProgress;
