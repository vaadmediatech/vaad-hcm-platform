import { cn } from "@/lib/utils";
import { Ban, CircleCheck, CircleX, Clock, type LucideIcon } from "lucide-react";
import { useLeaveOverview } from "../hooks/useLeaveOverview";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

interface StatusStyle {
  label: string;
  icon: LucideIcon;
  bar: string;
  iconColor: string;
}

/* Status colours are reserved for state and always ship with an icon + label. */
const STATUS: Record<string, StatusStyle> = {
  pending: { label: "Pending", icon: Clock, bar: "bg-warning", iconColor: "text-amber-600" },
  approved: { label: "Approved", icon: CircleCheck, bar: "bg-success", iconColor: "text-green-600" },
  rejected: { label: "Rejected", icon: CircleX, bar: "bg-destructive", iconColor: "text-red-600" },
  cancelled: { label: "Cancelled", icon: Ban, bar: "bg-slate-400", iconColor: "text-slate-500" },
};

const ORDER = ["pending", "approved", "rejected", "cancelled"];

const fallbackStyle = (status: string): StatusStyle => ({
  label: status.charAt(0).toUpperCase() + status.slice(1),
  icon: Clock,
  bar: "bg-slate-300",
  iconColor: "text-slate-500",
});

const numberFormat = new Intl.NumberFormat("en-US");

interface LeaveStatusBreakdownProps {
  description?: string;
  viewAllHref?: string;
  className?: string;
}

/*
 * Share of leave requests by status: a thin segmented bar for the
 * part-to-whole shape, with a legend that prints every count and share.
 */
const LeaveStatusBreakdown = ({
  description = "All leave requests by status",
  viewAllHref = "/leave",
  className,
}: LeaveStatusBreakdownProps) => {
  const { data, isLoading, error, refetch } = useLeaveOverview();

  const items = [...(data?.data ?? [])]
    .filter((item) => item.count > 0)
    .sort((a, b) => {
      const ai = ORDER.indexOf(a.leaveStatus);
      const bi = ORDER.indexOf(b.leaveStatus);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });

  const total = items.reduce((sum, item) => sum + item.count, 0);

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load leave overview." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={4} />;
  } else if (total === 0) {
    body = <PanelEmpty title="No leave requests yet" description="Requests will be summarised here." />;
  } else {
    body = (
      <div className="flex flex-1 flex-col">
        <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
          {numberFormat.format(total)}
          <span className="ml-1.5 text-sm font-normal text-muted">requests</span>
        </p>

        <div
          role="img"
          aria-label={items
            .map((item) => `${(STATUS[item.leaveStatus] ?? fallbackStyle(item.leaveStatus)).label} ${item.count}`)
            .join(", ")}
          className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full"
        >
          {items.map((item) => {
            const style = STATUS[item.leaveStatus] ?? fallbackStyle(item.leaveStatus);
            return (
              <span
                key={item.leaveStatus}
                title={`${style.label}: ${item.count}`}
                className={cn("h-full first:rounded-l-full last:rounded-r-full", style.bar)}
                style={{ width: `${(item.count / total) * 100}%` }}
              />
            );
          })}
        </div>

        <ul className="mt-5 divide-y divide-border-light">
          {items.map((item) => {
            const style = STATUS[item.leaveStatus] ?? fallbackStyle(item.leaveStatus);
            const Icon = style.icon;
            const share = Math.round((item.count / total) * 100);

            return (
              <li key={item.leaveStatus} className="flex items-center gap-3 py-2.5 text-sm">
                <Icon aria-hidden="true" className={cn("h-4 w-4 shrink-0", style.iconColor)} />
                <span className="flex-1 text-foreground">{style.label}</span>
                <span className="tabular-nums font-medium text-foreground">
                  {numberFormat.format(item.count)}
                </span>
                <span className="w-10 text-right text-xs tabular-nums text-muted">{share}%</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <DashboardPanel
      title="Leave overview"
      description={description}
      action={{ label: "View all", to: viewAllHref }}
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default LeaveStatusBreakdown;
