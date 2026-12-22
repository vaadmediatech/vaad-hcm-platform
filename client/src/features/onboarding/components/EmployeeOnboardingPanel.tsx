import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { ArrowRight, CalendarClock, Rocket } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useEmployeeOnboarding } from "../hooks/useOnboarding";
import { dueLabel, formatDate } from "../utils/onboardingDisplay";
import ChecklistItemRow from "./ChecklistItemRow";
import ChecklistSections from "./ChecklistSections";
import ProgressRing from "./ProgressRing";
import StartOnboardingDialog from "./StartOnboardingDialog";

interface EmployeeOnboardingPanelProps {
  employeeId: string;
  employeeName: string;
}

/* Onboarding tab on an employee's profile (admin, HR and their manager). */
const EmployeeOnboardingPanel = ({ employeeId, employeeName }: EmployeeOnboardingPanelProps) => {
  const role = useAuthStore((state) => state.user?.role);
  const canManage = role === "admin" || role === "hr";
  const { data: run, isLoading, isError, refetch } = useEmployeeOnboarding(employeeId);
  const [starting, setStarting] = useState(false);

  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;

  if (isError) {
    return <ErrorState message="Couldn't load onboarding for this person." onRetry={() => refetch()} />;
  }

  if (!run) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden="true">
          <Rocket className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-medium text-foreground">{employeeName} isn't onboarding</p>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
          New employees start automatically. {canManage ? "You can start it for existing staff too." : ""}
        </p>
        {canManage && (
          <Button type="button" className="mt-4 gap-2" onClick={() => setStarting(true)}>
            <Rocket className="h-4 w-4" aria-hidden="true" />
            Start onboarding
          </Button>
        )}
        {starting && <StartOnboardingDialog open onOpenChange={setStarting} initialEmployeeId={employeeId} />}
      </div>
    );
  }

  const finished = run.status === "COMPLETED";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <ProgressRing percent={run.percent} size={64} stroke={6} tone={finished ? "success" : run.overdue ? "danger" : "primary"} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {finished ? `Completed on ${formatDate(run.completedAt)}` : `${run.done} of ${run.total} required items done`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Started {formatDate(run.startDate)} · Due {formatDate(run.dueDate)}
          </p>
          {!finished && (
            <span
              className={cn(
                "mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                run.overdue ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {dueLabel(run.daysLeft)}
            </span>
          )}
        </div>
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to={`/onboarding?tab=team&employee=${employeeId}`}>
            Manage
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <ChecklistSections
        compact
        items={run.items}
        renderItem={(item, index) => <ChecklistItemRow key={item.material.id} item={item} index={index} readOnly />}
      />
    </div>
  );
};

export default EmployeeOnboardingPanel;
