import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, CalendarClock, PieChart, Users } from "lucide-react";
import { useDepartments } from "../hooks/useDepartments";
import { useTeamStatusBreakdown } from "../hooks/useTeamStatusBreakdown";
import type { Department } from "../types/departments.types";
import { departmentProfile } from "../utils/departmentDisplay";
import DepartmentStatusBar from "./DepartmentStatusBar";

interface DepartmentInsightsProps {
  department: Department;
}

const Stat = ({ icon: Icon, label, value, detail }: { icon: typeof Users; label: string; value: React.ReactNode; detail: string }) => (
  <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
    <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
    </p>
    <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">{value}</p>
    <p className="mt-0.5 text-xs text-slate-500">{detail}</p>
  </div>
);

/* Headline numbers and who is working, on leave or inactive today. */
const DepartmentInsights = ({ department }: DepartmentInsightsProps) => {
  const { data: stats, isLoading, error, refetch } = useTeamStatusBreakdown(department.id);
  const { data: departments = [] } = useDepartments();

  const totalAssigned = departments.reduce((sum, d) => sum + (d.employee_count ?? 0), 0);
  const share = totalAssigned ? Math.round(((department.employee_count ?? 0) / totalAssigned) * 100) : 0;
  const rank =
    [...departments].sort((a, b) => (b.employee_count ?? 0) - (a.employee_count ?? 0)).findIndex((d) => d.id === department.id) + 1;
  const profile = departmentProfile(department);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="Headcount" value={stats?.total ?? department.employee_count ?? 0} detail="Excludes terminated staff" />
        <Stat
          icon={PieChart}
          label="Share of assigned staff"
          value={`${share}%`}
          detail={rank && departments.length ? `#${rank} of ${departments.length} departments by size` : "—"}
        />
        <Stat icon={CalendarClock} label="On leave today" value={stats?.onLeave.count ?? "—"} detail="Approved leave covering today" />
        <Stat icon={AlertCircle} label="Profile complete" value={`${profile.percent}%`} detail={`Created ${new Date(department.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-foreground">Who is working today</h2>
        <p className="text-xs text-slate-500">Everyone assigned to {department.name}, by status</p>
        <div className="mt-5">
          {isLoading ? (
            <Skeleton className="h-24" />
          ) : error || !stats ? (
            <p role="alert" className="flex items-center gap-2 text-sm text-red-700">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> We couldn't load the breakdown.
              <button type="button" onClick={() => void refetch()} className="font-medium hover:underline">
                Try again
              </button>
            </p>
          ) : stats.total === 0 ? (
            <p className="text-sm text-slate-500">No one is assigned to this department yet.</p>
          ) : (
            <DepartmentStatusBar stats={stats} size="lg" />
          )}
        </div>
      </section>
    </div>
  );
};

export default DepartmentInsights;
