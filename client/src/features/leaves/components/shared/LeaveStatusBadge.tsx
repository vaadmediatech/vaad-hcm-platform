import { cn } from "@/lib/utils";
import { statusMeta } from "../../utils/leaveFormat";

const LeaveStatusBadge = ({ status, className }: { status: string; className?: string }) => {
  const meta = statusMeta(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        meta.badge,
        className
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
};

export default LeaveStatusBadge;
