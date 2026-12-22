import { cn } from "@/lib/utils";
import { formatShortDate } from "@/utils/date";
import { AlertTriangle, CalendarClock } from "lucide-react";
import { isFixedTerm } from "../../constants/employeeProfile";
import type { Employee } from "../../types/employee.types";
import { daysUntilDate, relativeDays, termUrgency } from "../../utils/contractTerm";

interface ContractTermBannerProps {
  employee: Employee;
  /** Opens the edit dialog (to renew / change the end date). */
  onEdit?: () => void;
}

const tones = {
  neutral: "border-sky-100 bg-sky-50/70 text-sky-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  overdue: "border-red-200 bg-red-50 text-red-900",
};

/* For contract and intern staff: when their term ends, with urgency as it approaches. */
const ContractTermBanner = ({ employee, onEdit }: ContractTermBannerProps) => {
  const { employment_type, contract_end_date, status } = employee.employment;
  const current = status === "active" || status === "unconfirmed";
  if (!isFixedTerm(employment_type) || !current) return null;

  const term = employment_type === "intern" ? "Internship" : "Contract";

  if (!contract_end_date) {
    return (
      <div role="status" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-sm", tones.warning)}>
        <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
        <p className="min-w-0 flex-1">
          <span className="font-medium">{term} end date missing.</span> Add it so HR is reminded before it ends.
        </p>
        {onEdit && (
          <button type="button" onClick={onEdit} className="rounded text-sm font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Add end date
          </button>
        )}
      </div>
    );
  }

  const days = daysUntilDate(contract_end_date);
  const urgency = termUrgency(days);
  const Icon = urgency === "neutral" ? CalendarClock : AlertTriangle;

  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-sm", tones[urgency])}>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1">
        {days >= 0 ? (
          <>
            <span className="font-medium">
              {term} ends {relativeDays(days)}
            </span>{" "}
            · {formatShortDate(contract_end_date)}
          </>
        ) : (
          <>
            <span className="font-medium">
              {term} ended {relativeDays(days)}
            </span>{" "}
            ({formatShortDate(contract_end_date)}) but they're still active. Renew it or record their exit.
          </>
        )}
      </p>
      {onEdit && (
        <button type="button" onClick={onEdit} className="rounded text-sm font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {days >= 0 ? "Change end date" : "Renew"}
        </button>
      )}
    </div>
  );
};

export default ContractTermBanner;
