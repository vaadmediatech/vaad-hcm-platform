import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { inputClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { cn } from "@/lib/utils";
import { Loader2, Rocket, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { useOnboardingCandidates, useStartOnboarding } from "../hooks/useOnboarding";
import { apiErrorMessage, formatDate } from "../utils/onboardingDisplay";

interface StartOnboardingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selects someone (e.g. from their profile). */
  initialEmployeeId?: string;
}

/* Put people on onboarding. New hires are added automatically; this is for everyone else. */
const StartOnboardingDialog = ({ open, onOpenChange, initialEmployeeId }: StartOnboardingDialogProps) => {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [selected, setSelected] = useState<Set<string>>(() => new Set(initialEmployeeId ? [initialEmployeeId] : []));
  const [dueDate, setDueDate] = useState("");

  const { data: people = [], isLoading, isFetching } = useOnboardingCandidates(deferredSearch, open);
  const start = useStartOnboarding();

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = async () => {
    try {
      const result = await start.mutateAsync({
        employeeIds: [...selected],
        ...(dueDate ? { dueDate } : {}),
      });
      const started = result.data.started.length;
      const skipped = result.data.skipped.length;
      if (started) toast.success(started === 1 ? "Onboarding started" : `Onboarding started for ${started} people`, {
        description: "They've been notified and can begin right away.",
      });
      if (skipped) toast.warning(`${skipped} ${skipped === 1 ? "person was" : "people were"} skipped (already onboarding or no longer working here).`);
      onOpenChange(false);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !start.isPending && onOpenChange(next)}>
      <DialogContent size="lg">
        <DialogHeader icon={<Rocket />}>
          <DialogTitle>Start onboarding</DialogTitle>
          <DialogDescription>
            New employees start automatically. Use this for people added before onboarding existed, or who need to redo it.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people by name or job title"
              aria-label="Search people"
              className={cn(inputClass, "pl-9")}
            />
          </div>

          <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200" aria-busy={isFetching}>
            {isLoading ? (
              <p className="p-6 text-center text-sm text-slate-500">Loading people…</p>
            ) : people.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                {deferredSearch ? "No one matches that search." : "Everyone working here already has onboarding."}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {people.map((person) => {
                  const checked = selected.has(person.id);
                  return (
                    <li key={person.id}>
                      <label className={cn("flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-slate-50", checked && "bg-primary/5")}>
                        <Checkbox checked={checked} onCheckedChange={() => toggle(person.id)} aria-label={`Select ${person.first_name} ${person.last_name}`} />
                        <PersonAvatar firstName={person.first_name} lastName={person.last_name} avatarUrl={person.avatar_url} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {person.first_name} {person.last_name}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {[person.job_title, person.hire_date ? `Joined ${formatDate(person.hire_date)}` : null].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="grid gap-1.5 sm:max-w-xs">
            <label htmlFor="start-due" className="text-[13px] font-medium text-slate-700">Due date (optional)</label>
            <input id="start-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
            <p className="text-xs text-slate-500">Leave empty for 14 days after each person's start.</p>
          </div>
        </DialogBody>

        <DialogFooter className="sm:justify-between">
          <span className="self-center text-xs text-slate-500">
            {selected.size} {selected.size === 1 ? "person" : "people"} selected
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={start.isPending}>
              Cancel
            </Button>
            <Button type="button" onClick={submit} disabled={selected.size === 0 || start.isPending}>
              {start.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Start onboarding
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StartOnboardingDialog;
