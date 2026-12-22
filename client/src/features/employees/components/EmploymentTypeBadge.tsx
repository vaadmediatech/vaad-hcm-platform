import { cn } from "@/lib/utils";
import { EMPLOYMENT_TYPE_BADGE, EMPLOYMENT_TYPE_LABELS } from "../constants/employeeProfile";
import type { EmploymentType } from "../types/employee.types";

interface EmploymentTypeBadgeProps {
  type: EmploymentType;
  /** Full-time is the default, so it's hidden unless asked for. */
  showFullTime?: boolean;
  className?: string;
}

const EmploymentTypeBadge = ({ type, showFullTime = false, className }: EmploymentTypeBadgeProps) => {
  if (type === "full-time" && !showFullTime) return null;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase",
        EMPLOYMENT_TYPE_BADGE[type] ?? EMPLOYMENT_TYPE_BADGE["full-time"],
        className
      )}
    >
      {EMPLOYMENT_TYPE_LABELS[type] ?? type}
    </span>
  );
};

export default EmploymentTypeBadge;
