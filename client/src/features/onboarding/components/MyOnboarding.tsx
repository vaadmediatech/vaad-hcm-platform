import ErrorState from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { ArrowRight, CalendarClock, Check, PartyPopper, ScrollText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useMyOnboarding, useOnboardingActions } from "../hooks/useOnboarding";
import type { ChecklistItem } from "../types/onboarding.types";
import { apiErrorMessage, dueLabel, formatDate } from "../utils/onboardingDisplay";
import ChecklistItemRow from "./ChecklistItemRow";
import ChecklistSections from "./ChecklistSections";
import LibraryPreview from "./LibraryPreview";
import MaterialReaderDialog from "./MaterialReaderDialog";
import ProgressRing from "./ProgressRing";
import SignOffDialog from "./SignOffDialog";

/* The signed-in employee's onboarding: progress, what's next, and the checklist. */
const MyOnboarding = () => {
  const user = useAuthStore((state) => state.user);
  const { data: checklist, isLoading, isError, refetch } = useMyOnboarding();
  const { open, complete, undo, acknowledge } = useOnboardingActions();

  const [reading, setReading] = useState<ChecklistItem | null>(null);
  const [signing, setSigning] = useState<ChecklistItem | null>(null);
  const [signError, setSignError] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: "complete" | "undo" } | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return <ErrorState message="Couldn't load your onboarding." onRetry={() => refetch()} />;
  }

  if (!checklist) return <LibraryPreview />;

  const finished = checklist.status === "COMPLETED";
  const nextUp = checklist.items.find(
    (item) => item.material.isRequired && item.status !== "completed" && item.status !== "signed"
  );

  const openItem = (item: ChecklistItem) => {
    if (item.material.source === "PAGE") {
      setReading(item);
    } else if (item.material.documentUrl) {
      window.open(item.material.documentUrl, "_blank", "noopener,noreferrer");
    } else {
      toast.error("This file can't be opened right now. Try again later or ask HR.");
      return;
    }
    if (item.status === "not_started") open.mutate(item.material.id);
  };

  const run = async (id: string, action: "complete" | "undo") => {
    setBusy({ id, action });
    try {
      await (action === "complete" ? complete : undo).mutateAsync(id);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const signOff = async (fullName: string) => {
    if (!signing) return;
    setSignError(null);
    try {
      await acknowledge.mutateAsync({ materialId: signing.material.id, fullName });
      toast.success(`Signed off: ${signing.material.title}`);
      setSigning(null);
      setReading(null);
    } catch (error) {
      setSignError(apiErrorMessage(error));
      throw error;
    }
  };

  const tone = finished ? "success" : checklist.overdue ? "danger" : "primary";
  const readingDone = reading && (reading.status === "completed" || reading.status === "signed");

  return (
    <div className="space-y-5">
      {/* Progress summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ProgressRing percent={checklist.percent} size={96} stroke={8} caption="complete" tone={tone} />

          <div className="min-w-0 flex-1">
            {finished ? (
              <>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
                  <PartyPopper className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  You've finished onboarding
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Completed on {formatDate(checklist.completedAt)}. You can come back to any material at any time.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-foreground">
                  Welcome to the team{user?.first_name ? `, ${user.first_name}` : ""}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  <span className="font-medium text-foreground tabular-nums">
                    {checklist.done} of {checklist.total}
                  </span>{" "}
                  required items done. Work through them in order; policies need your sign-off.
                </p>
                <p
                  className={cn(
                    "mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                    checklist.overdue ? "bg-red-50 text-red-700" : checklist.daysLeft <= 3 ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-700"
                  )}
                >
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  {dueLabel(checklist.daysLeft)} · {formatDate(checklist.dueDate)}
                </p>
              </>
            )}
          </div>

          {nextUp && !finished && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 sm:w-72">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">Up next</p>
              <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">{nextUp.material.title}</p>
              <Button type="button" size="sm" className="mt-3 w-full gap-1.5" onClick={() => openItem(nextUp)}>
                {nextUp.status === "not_started" ? "Start" : "Continue"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </section>

      {checklist.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          HR hasn't added any materials yet. You'll be notified when there is something to do.
        </div>
      ) : (
        <ChecklistSections
          items={checklist.items}
          renderItem={(item, index) => (
            <ChecklistItemRow
              key={item.material.id}
              item={item}
              index={index}
              locked={finished}
              busy={busy?.id === item.material.id ? busy.action : null}
              onOpen={() => openItem(item)}
              onComplete={() => run(item.material.id, "complete")}
              onUndo={finished ? undefined : () => run(item.material.id, "undo")}
              onSignOff={() => {
                setSignError(null);
                setSigning(item);
              }}
            />
          )}
        />
      )}

      {reading && (
        <MaterialReaderDialog
          material={reading.material}
          open
          onOpenChange={(value) => !value && setReading(null)}
          action={
            readingDone ? (
              <span className="inline-flex items-center gap-1.5 px-2 text-sm font-medium text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
                {reading.status === "signed" ? "Signed off" : "Done"}
              </span>
            ) : reading.material.requiresAcknowledgement ? (
              <Button type="button" className="gap-1.5" onClick={() => setSigning(reading)}>
                <ScrollText className="h-4 w-4" aria-hidden="true" />
                Sign off
              </Button>
            ) : (
              <Button
                type="button"
                disabled={busy?.id === reading.material.id}
                onClick={async () => {
                  await run(reading.material.id, "complete");
                  setReading(null);
                }}
              >
                Mark as done
              </Button>
            )
          }
        />
      )}

      {signing && (
        <SignOffDialog
          material={signing.material}
          open
          onOpenChange={(value) => !value && setSigning(null)}
          onConfirm={signOff}
          isPending={acknowledge.isPending}
          error={signError}
        />
      )}
    </div>
  );
};

export default MyOnboarding;
