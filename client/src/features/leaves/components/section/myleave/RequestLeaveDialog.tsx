import { useMemo, useState, type ReactNode } from "react";
import { AlertCircle, CalendarPlus, Info } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ButtonLoader from "@/components/common/ButtonLoader";
import { useGetLeaveTypes } from "@/features/leaves/hooks/useGetLeaveType";
import { useGetMyLeaveBalance } from "@/features/leaves/hooks/useGetMyLeaveBalance";
import { useSubmitLeaveRequest } from "@/features/leaves/hooks/useSubmitLeaveRequest";
import type { LeaveApiError } from "@/features/leaves/types/leave.types";
import { countWorkingDays, formatLeaveRange, pluralDays, todayISO } from "@/features/leaves/utils/leaveFormat";
import { cn } from "@/lib/utils";

interface RequestLeaveDialogProps {
  /** Custom trigger; defaults to a "Request leave" button. */
  trigger?: ReactNode;
  /** Pre-select a leave type (e.g. from a balance card). */
  defaultLeaveTypeId?: string;
}

const RequestLeaveDialog = ({ trigger, defaultLeaveTypeId = "" }: RequestLeaveDialogProps) => {
  const [open, setOpen] = useState(false);
  const [leaveTypeId, setLeaveTypeId] = useState(defaultLeaveTypeId);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");

  const { data: typesData } = useGetLeaveTypes();
  const { data: balanceData } = useGetMyLeaveBalance();
  const { mutate: submit, isPending } = useSubmitLeaveRequest();

  const myBalances = balanceData?.data.balances ?? [];
  // Only the leave types this person qualifies for (or already holds a balance in).
  const leaveTypes = (typesData?.data ?? []).filter(
    (type) => type.eligible !== false || myBalances.some((b) => b.leaveType.id === type.id)
  );
  const selectedType = leaveTypes.find((type) => type.id === leaveTypeId);
  const balance = balanceData?.data.balances.find((b) => b.leaveType.id === leaveTypeId);

  const workingDays = useMemo(() => countWorkingDays(startDate, endDate), [startDate, endDate]);
  const datesChosen = !!startDate && !!endDate;
  const endBeforeStart = datesChosen && endDate < startDate;
  const crossesYear = datesChosen && !endBeforeStart && startDate.slice(0, 4) !== endDate.slice(0, 4);
  const weekendOnly = datesChosen && !endBeforeStart && workingDays === 0;
  const sameYearAsBalance = !balance || startDate.slice(0, 4) === String(balance.year);
  const remaining = balance && sameYearAsBalance ? balance.remaining : null;
  const notEnough = remaining !== null && workingDays > remaining;
  const needsDocument = !!selectedType?.requires_document;

  const problem = endBeforeStart
    ? "The end date is before the start date."
    : crossesYear
      ? "Leave can't run across two calendar years. Make one request per year."
      : weekendOnly
        ? "Those dates are a weekend. Choose at least one working day."
        : notEnough
          ? `You only have ${pluralDays(remaining ?? 0)} of ${selectedType?.name} left.`
          : needsDocument
            ? `${selectedType?.name} needs a supporting document, so HR books it for you.`
            : null;

  const reset = () => {
    setLeaveTypeId(defaultLeaveTypeId);
    setStartDate("");
    setEndDate("");
    setReason("");
  };

  const handleOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) reset();
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!leaveTypeId || !datesChosen || problem) return;

    submit(
      { leave_type_id: leaveTypeId, start_date: startDate, end_date: endDate, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success("Leave request sent. You'll be notified when it's reviewed.");
          handleOpenChange(false);
        },
        onError: (error) => {
          toast.error(
            axios.isAxiosError<LeaveApiError>(error)
              ? error.response?.data?.message || "Couldn't submit the request."
              : "Couldn't submit the request."
          );
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="h-9 gap-2 px-4">
            <CalendarPlus className="size-4" />
            Request leave
          </Button>
        )}
      </DialogTrigger>

      <DialogContent size="md">
        <DialogHeader icon={<CalendarPlus />}>
          <DialogTitle>Request leave</DialogTitle>
          <DialogDescription>Your manager (or HR) reviews it and you're notified of the decision.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-5">
            {/* Leave type as selectable cards */}
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium text-slate-900">Type of leave</legend>
              {typesData && leaveTypes.length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">
                  There's no leave you can request right now. Ask HR if you think this is wrong.
                </p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {leaveTypes.map((type) => {
                  const typeBalance = balanceData?.data.balances.find((b) => b.leaveType.id === type.id);
                  const active = leaveTypeId === type.id;
                  return (
                    <label
                      key={type.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition",
                        active ? "border-[#1078A9] bg-[#1078A9]/5 ring-1 ring-[#1078A9]" : "border-slate-200 hover:border-slate-300"
                      )}
                    >
                      <input
                        type="radio"
                        name="leave-type"
                        value={type.id}
                        checked={active}
                        onChange={() => setLeaveTypeId(type.id)}
                        className="mt-1 accent-[#1078A9]"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-900">{type.name}</span>
                        <span className="block text-xs text-slate-500">
                          {typeBalance ? `${pluralDays(typeBalance.remaining)} left` : type.is_paid ? "Paid" : "Unpaid"}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="leave-start">First day</Label>
                <Input
                  id="leave-start"
                  type="date"
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    if (!endDate || event.target.value > endDate) setEndDate(event.target.value);
                  }}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="leave-end">Last day</Label>
                <Input
                  id="leave-end"
                  type="date"
                  value={endDate}
                  min={startDate || todayISO()}
                  onChange={(event) => setEndDate(event.target.value)}
                  required
                />
              </div>
            </div>

            {/* Live summary */}
            {datesChosen && !endBeforeStart && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{formatLeaveRange(startDate, endDate)}</p>
                  <p className="text-xs text-slate-500">Weekends aren't counted</p>
                </div>
                <div className="text-right">
                  <p className="text-lg leading-none font-bold text-slate-900 tabular-nums">{workingDays}</p>
                  <p className="text-xs text-slate-500">working {workingDays === 1 ? "day" : "days"}</p>
                  {remaining !== null && !notEnough && workingDays > 0 && (
                    <p className="mt-1 text-[11px] text-emerald-600">{pluralDays(remaining - workingDays)} left after</p>
                  )}
                </div>
              </div>
            )}

            {problem && (
              <p
                className={cn(
                  "flex items-start gap-2 rounded-lg px-3 py-2 text-xs",
                  needsDocument && !notEnough && !endBeforeStart && !crossesYear && !weekendOnly
                    ? "bg-sky-50 text-sky-800"
                    : "bg-rose-50 text-rose-700"
                )}
              >
                {needsDocument ? <Info className="mt-0.5 size-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 size-3.5 shrink-0" />}
                {problem}
              </p>
            )}

            {/* Reason */}
            <div className="space-y-1.5">
              <Label htmlFor="leave-reason">
                Note for your reviewer <span className="font-normal text-slate-400">(optional)</span>
              </Label>
              <textarea
                id="leave-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={1000}
                placeholder="e.g. Family trip; Ada will cover my tickets."
                rows={3}
                className="w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-[#1078A9] focus:ring-2 focus:ring-[#1078A9]/15"
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || !leaveTypeId || !datesChosen || !!problem}>
              {isPending ? (
                <ButtonLoader text="Sending…" />
              ) : workingDays > 0 && !problem ? (
                `Request ${pluralDays(workingDays)}`
              ) : (
                "Send request"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default RequestLeaveDialog;
