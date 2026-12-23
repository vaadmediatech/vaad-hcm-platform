import { useSearchParams } from "react-router-dom";
import LeaveTabs from "@/features/leaves/components/LeaveTabs";
import { visibleLeaveTabs, type LeaveTabId } from "@/features/leaves/components/leaveTabs.config";
import LeaveOverview from "@/features/leaves/components/section/overview/LeaveOverview";
import LeaveRequests from "@/features/leaves/components/section/leave request/LeaveRequests";
import LeaveBalance from "@/features/leaves/components/section/leavebalance/LeaveBalance";
import LeaveTypes from "@/features/leaves/components/section/leavetypes/LeaveTypes";
import MyLeave from "@/features/leaves/components/section/myleave/MyLeave";
import RequestLeaveDialog from "@/features/leaves/components/section/myleave/RequestLeaveDialog";
import { useLeaveStats } from "@/features/leaves/hooks/useLeaveStats";
import { useAuthStore } from "@/store/auth.store";

type RequestStatus = "pending" | "approved" | "rejected" | "cancelled" | "all";
const STATUSES: RequestStatus[] = ["pending", "approved", "rejected", "cancelled", "all"];

const SUBTITLES: Record<string, string> = {
  admin: "Review requests, see who's out and manage leave policy for the whole company.",
  hr: "Review requests, see who's out and manage leave policy for the whole company.",
  manager: "Review your team's requests and see who's out.",
};

/*
 * /leave. The tab lives in the URL (?tab=requests&status=pending) so notifications and
 * "View all" links open the right place, and refresh keeps it.
 */
const LeavePage = () => {
  const role = useAuthStore((state) => state.user?.role);
  const [params, setParams] = useSearchParams();
  const { data: stats } = useLeaveStats();

  const tabs = visibleLeaveTabs(role);
  const requested = params.get("tab") as LeaveTabId | null;
  const activeTab: LeaveTabId = tabs.some((t) => t.id === requested) ? requested! : tabs[0]?.id ?? "my-leave";
  const statusParam = params.get("status") as RequestStatus | null;
  const status: RequestStatus = statusParam && STATUSES.includes(statusParam) ? statusParam : "pending";

  const go = (tab: LeaveTabId, nextStatus?: RequestStatus) => {
    const next = new URLSearchParams();
    next.set("tab", tab);
    if (tab === "requests" && nextStatus) next.set("status", nextStatus);
    setParams(next, { replace: false });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Leave</h1>
          <p className="mt-1 text-sm text-slate-500">{SUBTITLES[role ?? ""] ?? "Your leave balances and requests."}</p>
        </div>
        <RequestLeaveDialog />
      </header>

      <LeaveTabs
        role={role}
        activeTab={activeTab}
        onTabChange={(tab) => go(tab)}
        pendingCount={stats?.data.pendingRequests}
      />

      {activeTab === "overview" && (
        <LeaveOverview
          onOpenRequests={(s) => go("requests", s)}
          onOpenTypes={role === "admin" || role === "hr" ? () => go("types") : undefined}
        />
      )}
      {/* key: switching status from outside (overview links) restarts the list on that tab */}
      {activeTab === "requests" && <LeaveRequests key={status} initialStatus={status} />}
      {activeTab === "balances" && <LeaveBalance />}
      {activeTab === "types" && <LeaveTypes />}
      {activeTab === "my-leave" && <MyLeave />}
    </div>
  );
};

export default LeavePage;
