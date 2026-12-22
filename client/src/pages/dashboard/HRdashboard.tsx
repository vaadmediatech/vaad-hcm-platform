import DashboardHeader from "@/features/dashboard/components/DashboardHeader";
import DepartmentHeadcountChart from "@/features/dashboard/components/DepartmentHeadcountChart";
import KpiGrid, { type KpiItem } from "@/features/dashboard/components/KpiGrid";
import LeaveRequestsPanel from "@/features/dashboard/components/LeaveRequestsPanel";
import LeaveStatusBreakdown from "@/features/dashboard/components/LeaveStatusBreakdown";
import ContractsEndingPanel from "@/features/dashboard/components/ContractsEndingPanel";
import OnLeaveTodayPanel from "@/features/dashboard/components/OnLeaveTodayPanel";
import { useDashboardStats } from "@/features/dashboard/hooks/useDashboardStats";
import { ClipboardList, UserCheck, UserPlus, Users, UserX } from "lucide-react";

const percentOf = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}% of workforce` : "No employees yet";

const HRdashboard = () => {
  const { data, isLoading, error, refetch } = useDashboardStats();
  const stats = data?.data;
  const total = stats?.totalEmployees ?? 0;

  const kpis: KpiItem[] = [
    {
      label: "Total employees",
      value: total,
      icon: Users,
      context: "All employee records",
      href: "/employees",
    },
    {
      label: "Active employees",
      value: stats?.activeEmployees ?? 0,
      icon: UserCheck,
      context: percentOf(stats?.activeEmployees ?? 0, total),
    },
    {
      label: "Inactive employees",
      value: stats?.inactiveEmployees ?? 0,
      icon: UserX,
      context: percentOf(stats?.inactiveEmployees ?? 0, total),
    },
    {
      label: "Pending leave requests",
      value: stats?.pendingLeaveRequests ?? 0,
      icon: ClipboardList,
      context: "Nothing awaiting approval",
      href: "/leave",
      needsAttention: true,
    },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <DashboardHeader
        subtitle="Workforce, leave activity and HR operations."
        primaryAction={{ label: "Add employee", to: "/employees", icon: UserPlus }}
      />

      <KpiGrid items={kpis} isLoading={isLoading} error={error} onRetry={refetch} />

      <div className="grid gap-6 lg:grid-cols-3">
        <DepartmentHeadcountChart className="lg:col-span-2" />
        <LeaveStatusBreakdown />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <LeaveRequestsPanel viewAllHref="/leave" className="lg:col-span-2" />
        <div className="flex min-w-0 flex-col gap-6">
          <OnLeaveTodayPanel />
          <ContractsEndingPanel />
        </div>
      </div>
    </div>
  );
};

export default HRdashboard;
