import { useGetMyLeaveBalance } from "@/features/leaves/hooks/useGetMyLeaveBalance";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/*
 * The signed-in employee's balance per leave type. Each meter shows used
 * (solid) and pending (light) days against the allocation, on a track of the
 * same hue; the numbers are always printed beside it.
 */
const LeaveBalancePanel = ({ className }: { className?: string }) => {
  const { data, isLoading, error, refetch } = useGetMyLeaveBalance();
  const balances = data?.data.balances ?? [];
  const year = balances[0]?.year;

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load your leave balance." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={3} />;
  } else if (balances.length === 0) {
    body = (
      <PanelEmpty
        title="No leave allocated yet"
        description="Your balances appear here once HR assigns leave for the year."
      />
    );
  } else {
    body = (
      <ul className="space-y-5">
        {balances.map((balance) => {
          const allocated = Math.max(balance.allocated, 0);
          const usedPct = allocated ? Math.min((balance.used / allocated) * 100, 100) : 0;
          const pendingPct = allocated
            ? Math.min((balance.pending / allocated) * 100, 100 - usedPct)
            : 0;

          return (
            <li key={balance.id}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="truncate text-sm font-medium text-foreground">
                  {balance.leaveType.name}
                </p>
                <p className="shrink-0 text-sm tabular-nums text-foreground">
                  <span className="font-semibold">{fmt(balance.remaining)}</span>
                  <span className="text-muted"> of {fmt(allocated)} days left</span>
                </p>
              </div>

              <div
                aria-hidden="true"
                className="mt-2 flex h-2 overflow-hidden rounded-full bg-primary-light"
              >
                <span className="h-full bg-primary" style={{ width: `${usedPct}%` }} />
                <span className="h-full bg-primary/35" style={{ width: `${pendingPct}%` }} />
              </div>

              <p className="mt-1.5 text-xs text-muted">
                {fmt(balance.used)} used
                {balance.pending > 0 && <> · {fmt(balance.pending)} pending approval</>}
              </p>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <DashboardPanel
      title="My leave balance"
      description={year ? `Leave year ${year}` : undefined}
      action={{ label: "Request leave", to: "/my-leave" }}
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default LeaveBalancePanel;
