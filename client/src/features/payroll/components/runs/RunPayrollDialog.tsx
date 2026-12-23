import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import ButtonLoader from "@/components/common/ButtonLoader";
import { errorMessage, usePreparePayroll } from "../../hooks/usePayroll";
import type { Period } from "../../types/payroll.types";
import { MONTH_NAMES, periodLabel } from "../../utils/payrollFormat";

interface RunPayrollDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultPeriod?: Period;
    /** Opens the new run once it's created. */
    onCreated: (id: string) => void;
}

/** The current month in Lagos. */
const thisMonth = (): Period => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "numeric" }).formatToParts(new Date());
    return { year: Number(parts.find((p) => p.type === "year")?.value), month: Number(parts.find((p) => p.type === "month")?.value) };
};

/** Next month back to 12 months ago: the months that can be run. */
const choices = () => {
    const now = thisMonth();
    const index = now.year * 12 + now.month - 1 + 1;
    return Array.from({ length: 14 }, (_, i) => {
        const at = index - i;
        return { year: Math.floor(at / 12), month: (at % 12) + 1 };
    });
};

const RunPayrollDialog = ({ open, onOpenChange, defaultPeriod, onCreated }: RunPayrollDialogProps) => {
    const options = choices();
    const fallback = defaultPeriod ?? thisMonth();
    const [value, setValue] = useState(`${fallback.year}-${fallback.month}`);
    const [error, setError] = useState<string | null>(null);
    const prepare = usePreparePayroll();

    // Start from the suggested month each time it opens.
    const [openedFor, setOpenedFor] = useState<string | null>(null);
    const key = open ? `${fallback.year}-${fallback.month}` : null;
    if (key !== openedFor) {
        setOpenedFor(key);
        if (key) {
            setValue(key);
            setError(null);
        }
    }

    const [year, month] = value.split("-").map(Number);

    const submit = async () => {
        setError(null);
        try {
            const result = await prepare.mutateAsync({ month, year });
            onOpenChange(false);
            onCreated(result.id);
        } catch (err) {
            setError(errorMessage(err, "Couldn't create the payroll."));
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !prepare.isPending && onOpenChange(next)}>
            <DialogContent size="md">
                <DialogHeader icon={<CalendarCheck />}>
                    <DialogTitle>Run payroll</DialogTitle>
                    <DialogDescription>Works out everyone's pay for the month from their salary. Nothing is paid until it's approved and marked as paid.</DialogDescription>
                </DialogHeader>
                <DialogBody className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="run-month" className="text-xs text-slate-600">
                            Month
                        </Label>
                        <select
                            id="run-month"
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:border-[#1078A9]"
                        >
                            {options.map((p) => (
                                <option key={`${p.year}-${p.month}`} value={`${p.year}-${p.month}`}>
                                    {periodLabel(p.year, p.month)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <ul className="space-y-1.5 rounded-lg bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                        <li>• People who join or leave during {MONTH_NAMES[month - 1]} are paid for the days they work.</li>
                        <li>• Salary changes during the month are split by day.</li>
                        {month === 12 && <li>• December includes the 13th Month (15% of annual basic salary).</li>}
                        <li>• You can recalculate as often as you like until it's reviewed.</li>
                    </ul>
                    {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
                </DialogBody>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={prepare.isPending}>
                        Cancel
                    </Button>
                    <Button onClick={submit} disabled={prepare.isPending}>
                        {prepare.isPending ? <ButtonLoader text="Calculating…" /> : `Calculate ${periodLabel(year, month)}`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default RunPayrollDialog;
