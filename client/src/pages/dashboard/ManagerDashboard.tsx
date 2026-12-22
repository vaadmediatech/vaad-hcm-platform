import DashboardHeader from "@/features/dashboard/components/DashboardHeader";
import KpiGrid, { type KpiItem } from "@/features/dashboard/components/KpiGrid";
import LeaveRequestsPanel from "@/features/dashboard/components/LeaveRequestsPanel";
import LeaveStatusBreakdown from "@/features/dashboard/components/LeaveStatusBreakdown";
import ContractsEndingPanel from "@/features/dashboard/components/ContractsEndingPanel";
import OnLeaveTodayPanel from "@/features/dashboard/components/OnLeaveTodayPanel";
import QuickLinksPanel from "@/features/dashboard/components/QuickLinksPanel";
import { useDashboardStats } from "@/features/dashboard/hooks/useDashboardStats";
import { CalendarOff, ClipboardCheck, ClipboardList, UserCheck, Users } from "lucide-react";

const ManagerDashboard = () => {
  const { data, isLoading, error, refetch } = useDashboardStats();
  const stats = data?.data;

  const kpis: KpiItem[] = [
    {
      label: "Team members",
      value: stats?.teamMembers ?? 0,
      icon: Users,
      context: "People reporting to you",
      href: "/employees",
    },
    {
      label: "Active team members",
      value: stats?.activeTeamMembers ?? 0,
      icon: UserCheck,
      context: "Currently active",
    },
    {
      label: "Pending approvals",
      value: stats?.pendingLeaveApprovals ?? 0,
      icon: ClipboardList,
      context: "Nothing awaiting your approval",
      href: "/leave",
      needsAttention: true,
    },
    {
      label: "On leave today",
      value: stats?.teamOnLeave ?? 0,
      icon: CalendarOff,
      context: "Team members out",
    },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <DashboardHeader
        subtitle="Your team's overview."
        primaryAction={{ label: "Review leave", to: "/leave", icon: ClipboardCheck }}
      />

      <KpiGrid items={kpis} isLoading={isLoading} error={error} onRetry={refetch} />

      <div className="grid gap-6 lg:grid-cols-3">
        <LeaveRequestsPanel
          title="Team leave requests"
          description="Latest requests from your team"
          viewAllHref="/leave"
          className="lg:col-span-2"
        />
        <LeaveStatusBreakdown description="Your team's requests by status" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <OnLeaveTodayPanel
          title="Team out today"
          description="Team members on approved leave"
          className="lg:col-span-2"
        />
        <div className="flex min-w-0 flex-col gap-6">
          <ContractsEndingPanel />
          <QuickLinksPanel />
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
