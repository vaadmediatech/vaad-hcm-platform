import DashboardHeader from "@/features/dashboard/components/DashboardHeader";
import KpiGrid, { type KpiItem } from "@/features/dashboard/components/KpiGrid";
import LeaveBalancePanel from "@/features/dashboard/components/LeaveBalancePanel";
import LeaveRequestsPanel from "@/features/dashboard/components/LeaveRequestsPanel";
import QuickLinksPanel from "@/features/dashboard/components/QuickLinksPanel";
import { useDashboardStats } from "@/features/dashboard/hooks/useDashboardStats";
import { CalendarPlus, CircleCheck, CircleX, Clock, Files } from "lucide-react";

const EmployeeDashboard = () => {
  const { data, isLoading, error, refetch } = useDashboardStats();
  const stats = data?.data;

  const kpis: KpiItem[] = [
    {
      label: "Pending requests",
      value: stats?.pendingLeaveRequests ?? 0,
      icon: Clock,
      context: "Awaiting a decision",
      href: "/my-leave",
    },
    {
      label: "Approved requests",
      value: stats?.approvedLeaveRequests ?? 0,
      icon: CircleCheck,
      context: "All time",
    },
    {
      label: "Declined requests",
      value: stats?.rejectedLeaveRequests ?? 0,
      icon: CircleX,
      context: "All time",
    },
    {
      label: "Leave types",
      value: stats?.totalLeaveTypes ?? 0,
      icon: Files,
      context: "Available to request",
    },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <DashboardHeader
        subtitle="Your leave, documents and profile in one place."
        primaryAction={{ label: "Request leave", to: "/my-leave", icon: CalendarPlus }}
      />

      <KpiGrid items={kpis} isLoading={isLoading} error={error} onRetry={refetch} />

      <div className="grid gap-6 lg:grid-cols-3">
        <LeaveBalancePanel className="lg:col-span-2" />
        <QuickLinksPanel />
      </div>

      <LeaveRequestsPanel
        title="My recent requests"
        description="Your latest leave requests"
        viewAllHref="/my-leave"
        showEmployee={false}
      />
    </div>
  );
};

export default EmployeeDashboard;
