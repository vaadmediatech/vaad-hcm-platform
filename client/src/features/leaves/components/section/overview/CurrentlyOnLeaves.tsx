import { Palmtree, Plane } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useCurrentlyOnLeaves } from "@/features/leaves/hooks/useCurrentlyOnLeaves";
import type { LeaveRequestSummary } from "@/features/leaves/types/leave.types";
import { formatLeaveRange, relativeReturn, relativeStart, typeColour } from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";
import LeavePanel, { PanelEmpty } from "../../shared/LeavePanel";

const Person = ({ leave, current }: { leave: LeaveRequestSummary; current: boolean }) => (
  <li className="flex items-center gap-3 px-5 py-3">
    <div className="relative">
      <PersonAvatar
        firstName={leave.employee.first_name}
        lastName={leave.employee.last_name}
        avatarUrl={leave.employee.avatar_url}
        size="sm"
      />
      <span
        aria-hidden="true"
        className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-white", typeColour(leave.leaveType.name).bar)}
      />
    </div>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium text-slate-900">
        {leave.employee.first_name} {leave.employee.last_name}
      </p>
      <p className="truncate text-xs text-slate-500">
        {leave.leaveType.name} · {formatLeaveRange(leave.start_date, leave.end_date)}
      </p>
    </div>
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        current ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-600"
      )}
    >
      {current ? relativeReturn(leave.end_date) : relativeStart(leave.start_date)}
    </span>
  </li>
);

/* Who is out today, and who is going on approved leave in the next 30 days. */
const CurrentlyOnLeaves = () => {
  const { data, isLoading, isError, refetch } = useCurrentlyOnLeaves(30);
  const leaves = data?.data ?? [];
  const now = leaves.filter((leave) => leave.is_current);
  const soon = leaves.filter((leave) => !leave.is_current);

  return (
    <LeavePanel title="Who's out" description="Today and the next 30 days" icon={<Plane />}>
      {isLoading ? (
        <div className="space-y-4 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-44" />
              </div>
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
      ) : leaves.length === 0 ? (
        <PanelEmpty icon={<Palmtree />} title="Everyone's in" description="No approved leave today or in the next 30 days." />
      ) : (
        <div className="max-h-[420px] overflow-y-auto">
          {now.length > 0 && (
            <>
              <p className="bg-slate-50/70 px-5 py-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Out today · {now.length}
              </p>
              <ul className="divide-y divide-slate-100">
                {now.map((leave) => (
                  <Person key={leave.id} leave={leave} current />
                ))}
              </ul>
            </>
          )}
          {soon.length > 0 && (
            <>
              <p className="bg-slate-50/70 px-5 py-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                Coming up · {soon.length}
              </p>
              <ul className="divide-y divide-slate-100">
                {soon.map((leave) => (
                  <Person key={leave.id} leave={leave} current={false} />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </LeavePanel>
  );
};

export default CurrentlyOnLeaves;
