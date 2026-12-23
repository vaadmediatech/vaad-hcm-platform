import LeaveStats from "./LeaveStats";
import PendingApprovals from "./PendingApprovals";
import CurrentlyOnLeaves from "./CurrentlyOnLeaves";
import RecentLeavesRequest from "./RecentLeavesRequest";
import LeavePolicyGlance from "./LeavePolicyGlance";

interface LeaveOverviewProps {
  onOpenRequests: (status?: "pending" | "approved" | "all") => void;
  onOpenTypes?: () => void;
}

const LeaveOverview = ({ onOpenRequests, onOpenTypes }: LeaveOverviewProps) => (
  <div className="space-y-6">
    <LeaveStats onOpenPending={() => onOpenRequests("pending")} onOpenApproved={() => onOpenRequests("approved")} />

    <div className="grid gap-6 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <PendingApprovals onViewAll={() => onOpenRequests("pending")} />
      </div>
      <CurrentlyOnLeaves />
    </div>

    <div className="grid gap-6 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <RecentLeavesRequest onViewAll={() => onOpenRequests("all")} />
      </div>
      <LeavePolicyGlance onManage={onOpenTypes} />
    </div>
  </div>
);

export default LeaveOverview;
