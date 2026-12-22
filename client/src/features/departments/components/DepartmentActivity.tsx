import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CalendarX,
  Crown,
  History,
  Pencil,
  Power,
  UserMinus,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useTeamRecentActivities } from "../hooks/useRecentActivity";
import type { ActivityAction, TeamRecentActivity } from "../types/departments.types";

interface DepartmentActivityProps {
  departmentId: string;
}

const ACTION_META: Partial<Record<ActivityAction, { icon: LucideIcon; tone: string }>> = {
  CREATED: { icon: Building2, tone: "bg-sky-50 text-sky-700 ring-sky-200" },
  UPDATED: { icon: Pencil, tone: "bg-slate-50 text-slate-600 ring-slate-200" },
  STATUS_CHANGED: { icon: Power, tone: "bg-slate-50 text-slate-600 ring-slate-200" },
  DEPARTMENT_ASSIGNED: { icon: UserPlus, tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  EMPLOYEE_ADDED: { icon: UserPlus, tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  EMPLOYEE_REMOVED: { icon: UserMinus, tone: "bg-rose-50 text-rose-700 ring-rose-200" },
  MANAGER_ASSIGNED: { icon: Crown, tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  MANAGER_REMOVED: { icon: Crown, tone: "bg-slate-50 text-slate-600 ring-slate-200" },
  LEAVE_APPROVED: { icon: CalendarCheck, tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  LEAVE_REJECTED: { icon: CalendarX, tone: "bg-rose-50 text-rose-700 ring-rose-200" },
  LEAVE_CANCELLED: { icon: CalendarX, tone: "bg-slate-50 text-slate-600 ring-slate-200" },
};

const dayLabel = (date: Date) => {
  const today = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(date)) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};

const groupByDay = (items: TeamRecentActivity[]) => {
  const groups: Array<{ label: string; items: TeamRecentActivity[] }> = [];
  for (const item of items) {
    const label = dayLabel(new Date(item.created_at));
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
};

/* The last changes in this department, grouped by day, newest first. */
const DepartmentActivity = ({ departmentId }: DepartmentActivityProps) => {
  const { data = [], isLoading, error, refetch } = useTeamRecentActivities(departmentId);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Activity</h2>
          <p className="text-xs text-slate-500">The 10 most recent changes in this department</p>
        </div>
      </header>

      <div className="p-5">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" aria-hidden="true" /> We couldn't load activity.
            <button type="button" onClick={() => void refetch()} className="font-medium hover:underline">
              Try again
            </button>
          </p>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-foreground">No activity yet</p>
            <p className="mt-1 text-sm text-slate-500">Changes to this department and its people will appear here.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupByDay(data).map((group) => (
              <div key={group.label}>
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{group.label}</h3>
                <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-px before:bg-slate-200">
                  {group.items.map((item) => {
                    const meta = ACTION_META[item.action] ?? { icon: History, tone: "bg-slate-50 text-slate-600 ring-slate-200" };
                    const Icon = meta.icon;
                    const time = new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                    return (
                      <li key={item.id} className="relative flex items-start gap-3">
                        <span className={cn("relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white", meta.tone)}>
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 pt-1">
                          <p className="text-sm leading-5 text-foreground">{item.description}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.user ? `${item.user.first_name} ${item.user.last_name} · ` : ""}
                            <time dateTime={item.created_at}>{time}</time>
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default DepartmentActivity;
