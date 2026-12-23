import { CalendarCheck2, CalendarClock, Hourglass, Plane } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLeaveStats } from "@/features/leaves/hooks/useLeaveStats";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface LeaveStatsProps {
  onOpenPending?: () => void;
  onOpenApproved?: () => void;
}

const Kpi = ({
  label,
  value,
  hint,
  icon,
  accent,
  onClick,
  highlight,
}: {
  label: string;
  value: number;
  hint: string;
  icon: ReactNode;
  accent: string;
  onClick?: () => void;
  highlight?: boolean;
}) => {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      {...(onClick && { type: "button" as const, onClick })}
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-xs transition",
        highlight ? "border-amber-200 ring-1 ring-amber-100" : "border-slate-200",
        onClick && "hover:-translate-y-0.5 hover:shadow-md"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <span className={cn("flex size-9 items-center justify-center rounded-xl [&_svg]:size-[18px]", accent)}>{icon}</span>
      </div>
      <span className="mt-3 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</span>
      <span className="mt-1 text-xs text-slate-500">{hint}</span>
      {onClick && (
        <span className="mt-3 text-xs font-medium text-[#1078A9] opacity-0 transition group-hover:opacity-100">View →</span>
      )}
    </Tag>
  );
};

const LeaveStats = ({ onOpenPending, onOpenApproved }: LeaveStatsProps) => {
  const { data, isLoading, isError, refetch } = useLeaveStats();
  const stats = data?.data;
  const year = new Date().getFullYear();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[134px] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
        Couldn't load leave figures.
        <button type="button" onClick={() => void refetch()} className="font-medium underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        label="Awaiting review"
        value={stats.pendingRequests}
        hint={stats.pendingRequests === 1 ? "request needs a decision" : "requests need a decision"}
        icon={<Hourglass />}
        accent="bg-amber-50 text-amber-600"
        highlight={stats.pendingRequests > 0}
        onClick={onOpenPending}
      />
      <Kpi
        label="On leave today"
        value={stats.currentlyOnLeave}
        hint={stats.currentlyOnLeave === 1 ? "person is out" : "people are out"}
        icon={<Plane />}
        accent="bg-violet-50 text-violet-600"
      />
      <Kpi
        label="Starting soon"
        value={stats.upcomingLeaves ?? 0}
        hint="approved, in the next 30 days"
        icon={<CalendarClock />}
        accent="bg-sky-50 text-sky-600"
        onClick={onOpenApproved}
      />
      <Kpi
        label={`Days taken in ${year}`}
        value={stats.daysTakenThisYear ?? 0}
        hint={`across ${stats.approvedLeaves} approved ${stats.approvedLeaves === 1 ? "request" : "requests"}`}
        icon={<CalendarCheck2 />}
        accent="bg-emerald-50 text-emerald-600"
      />
    </div>
  );
};

export default LeaveStats;
