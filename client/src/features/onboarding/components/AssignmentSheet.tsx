import ConfirmDialog from "@/components/common/ConfirmDialog";
import ErrorState from "@/components/common/ErrorState";
import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { inputClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { cn } from "@/lib/utils";
import { CalendarClock, ExternalLink, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useEmployeeOnboarding, useRemoveOnboarding, useUpdateOnboardingDueDate } from "../hooks/useOnboarding";
import { apiErrorMessage, dueLabel, formatDate, formatDateTime, toDateInput } from "../utils/onboardingDisplay";
import ChecklistItemRow from "./ChecklistItemRow";
import ChecklistSections from "./ChecklistSections";
import ProgressRing from "./ProgressRing";

interface AssignmentSheetProps {
  employeeId: string | null;
  onClose: () => void;
  /** Admin/HR can change the due date and remove the run; managers only watch. */
  canManage: boolean;
}

/* One person's onboarding, seen by HR or their manager. */
const AssignmentSheet = ({ employeeId, onClose, canManage }: AssignmentSheetProps) => {
  const { data: run, isLoading, isError, refetch } = useEmployeeOnboarding(employeeId);
  const updateDue = useUpdateOnboardingDueDate();
  const remove = useRemoveOnboarding();
  const [editingDue, setEditingDue] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const saveDue = async () => {
    if (!run || !editingDue) return;
    try {
      await updateDue.mutateAsync({ employeeId: run.employee.id, dueDate: editingDue });
      toast.success("Due date updated");
      setEditingDue(null);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const finished = run?.status === "COMPLETED";

  return (
    <Sheet open={!!employeeId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex h-full w-full flex-col gap-0 border-l border-slate-200 bg-slate-50 p-0 sm:max-w-2xl">
        {isLoading && (
          <div className="space-y-4 p-6">
            <SheetTitle className="sr-only">Loading onboarding</SheetTitle>
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        )}

        {isError && (
          <div className="p-6">
            <SheetTitle className="sr-only">Onboarding unavailable</SheetTitle>
            <ErrorState message="Couldn't load this person's onboarding." onRetry={() => refetch()} />
          </div>
        )}

        {!isLoading && !isError && !run && (
          <div className="p-6">
            <SheetTitle className="text-base font-semibold text-foreground">Not onboarding</SheetTitle>
            <SheetDescription className="mt-1 text-sm text-slate-500">
              This person has no onboarding, or it was removed.
            </SheetDescription>
          </div>
        )}

        {run && (
          <>
            <header className="border-b border-slate-200 bg-white px-6 py-5 pr-12">
              <div className="flex items-center gap-4">
                <PersonAvatar firstName={run.employee.first_name} lastName={run.employee.last_name} avatarUrl={run.employee.avatar_url} size="lg" />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="truncate text-base font-semibold text-foreground">
                    {run.employee.first_name} {run.employee.last_name}
                  </SheetTitle>
                  <SheetDescription className="truncate text-xs text-slate-500">
                    {[run.employee.job_title, run.employee.departments.map((d) => d.name).join(", ")].filter(Boolean).join(" · ") || "Onboarding"}
                  </SheetDescription>
                </div>
                <ProgressRing percent={run.percent} size={56} stroke={5} tone={finished ? "success" : run.overdue ? "danger" : "primary"} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-slate-500">Started</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{formatDate(run.startDate)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Due</dt>
                  <dd className={cn("mt-0.5 font-medium", run.overdue ? "text-red-700" : "text-foreground")}>
                    {formatDate(run.dueDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Progress</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                    {run.done} of {run.total} required
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">{finished ? "Completed" : "Last activity"}</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {finished ? formatDate(run.completedAt) : run.lastActivityAt ? formatDateTime(run.lastActivityAt) : "Not started"}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {!finished && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                      run.overdue ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"
                    )}
                  >
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                    {dueLabel(run.daysLeft)}
                  </span>
                )}

                {canManage && !finished && editingDue === null && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditingDue(toDateInput(run.dueDate))}>
                    Change due date
                  </Button>
                )}

                {canManage && editingDue !== null && (
                  <div className="flex items-center gap-2">
                    <label htmlFor="onboarding-due" className="sr-only">New due date</label>
                    <input
                      id="onboarding-due"
                      type="date"
                      value={editingDue}
                      min={toDateInput(run.startDate)}
                      onChange={(e) => setEditingDue(e.target.value)}
                      className={cn(inputClass, "h-8 w-40")}
                    />
                    <Button type="button" size="sm" onClick={saveDue} disabled={!editingDue || updateDue.isPending}>
                      Save
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setEditingDue(null)}>
                      Cancel
                    </Button>
                  </div>
                )}

                <Button asChild variant="ghost" size="sm" className="ml-auto gap-1.5">
                  <Link to={`/employees/${run.employee.id}`}>
                    Profile
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              {run.items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  The library is empty. Add materials to give people something to work through.
                </p>
              ) : (
                <ChecklistSections
                  compact
                  items={run.items}
                  renderItem={(item, index) => <ChecklistItemRow key={item.material.id} item={item} index={index} readOnly />}
                />
              )}

              {canManage && (
                <div className="mt-6 flex justify-end">
                  <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => setConfirmRemove(true)}>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove from onboarding
                  </Button>
                </div>
              )}
            </div>

            <ConfirmDialog
              open={confirmRemove}
              onOpenChange={setConfirmRemove}
              title={`Remove ${run.employee.first_name} from onboarding?`}
              description="Their progress is deleted. People who have already signed off policies can't be removed, so their sign-offs stay on record."
              confirmLabel="Remove"
              onConfirm={async () => {
                try {
                  await remove.mutateAsync(run.employee.id);
                  toast.success("Removed from onboarding");
                  onClose();
                } catch (error) {
                  toast.error(apiErrorMessage(error));
                  return false;
                }
              }}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default AssignmentSheet;
