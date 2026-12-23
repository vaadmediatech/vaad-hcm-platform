import { ScrollText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetLeaveTypes } from "@/features/leaves/hooks/useGetLeaveType";
import { typeColour } from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";
import LeavePanel, { PanelEmpty } from "../../shared/LeavePanel";

/* The leave types and their yearly allowance, as a quick reference. */
const LeavePolicyGlance = ({ onManage }: { onManage?: () => void }) => {
  const { data, isLoading } = useGetLeaveTypes();
  const types = data?.data ?? [];
  const max = Math.max(1, ...types.map((t) => t.default_days_per_year ?? 0));

  return (
    <LeavePanel
      title="Leave policy"
      description="Yearly allowance per person"
      icon={<ScrollText />}
      action={
        onManage && (
          <button type="button" onClick={onManage} className="text-xs font-medium text-[#1078A9] hover:underline">
            Manage
          </button>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-4 p-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : types.length === 0 ? (
        <PanelEmpty title="No leave types yet" description="Add leave types to let people book time off." />
      ) : (
        <ul className="space-y-4 p-5">
          {types.map((type) => {
            const days = type.default_days_per_year ?? 0;
            return (
              <li key={type.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-slate-800">{type.name}</span>
                  <span className="shrink-0 text-slate-500 tabular-nums">
                    <span className="font-semibold text-slate-900">{days}</span> days
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn("h-full rounded-full", typeColour(type.name).bar)}
                    style={{ width: `${(days / max) * 100}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {[
                    type.is_paid ? "Paid" : "Unpaid",
                    type.carries_over ? `carries over up to ${type.max_carryover_days}` : "no carry-over",
                    type.requires_document && "document needed",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </LeavePanel>
  );
};

export default LeavePolicyGlance;
