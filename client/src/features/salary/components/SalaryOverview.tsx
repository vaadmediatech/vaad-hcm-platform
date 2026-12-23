import { CalendarClock, CalendarDays, CheckCircle2, History } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmployeeSalary } from "../types/salary.types";
import { formatDay, money, salaryState } from "../utils/salaryUi";

interface SalaryOverviewProps {
    salary: EmployeeSalary;
}

const STATE = {
    ACTIVE: { label: "Active", icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15" },
    SCHEDULED: { label: "Starts later", icon: CalendarClock, className: "bg-sky-50 text-sky-700 ring-sky-600/15" },
    ENDED: { label: "Ended", icon: History, className: "bg-slate-100 text-slate-600 ring-slate-500/15" },
} as const;

/** The headline: what the person earns a year and what reaches them each month. */
const SalaryOverview = ({ salary }: SalaryOverviewProps) => {
    const state = salaryState(salary);
    const meta = STATE[state];
    const gross = Number(salary.monthlyGross);
    const paye = Number(salary.paye);
    const net = Number(salary.netPay);
    const netShare = gross > 0 ? Math.max(0, Math.min(100, (net / gross) * 100)) : 0;

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">Annual base salary</p>
                    <p className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums sm:text-4xl">
                        {money(salary.annualBaseSalary)}
                    </p>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                        <CalendarDays className="size-4 text-slate-400" />
                        {state === "SCHEDULED" ? "Takes effect" : "Effective"} {formatDay(salary.effectiveDate)}
                        {salary.endDate && <> · ends {formatDay(salary.endDate)}</>}
                    </p>
                </div>
                <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset", meta.className)}>
                    <meta.icon className="size-3.5" />
                    {meta.label}
                </span>
            </div>

            <div className="grid grid-cols-1 border-t border-slate-100 sm:grid-cols-3">
                <Figure label="Monthly gross" value={money(gross)} />
                <Figure label="PAYE each month" value={paye > 0 ? `− ${money(paye)}` : money(0)} muted />
                <Figure label="Take-home each month" value={money(net)} strong />
            </div>

            <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Take-home is {netShare.toFixed(netShare % 1 === 0 ? 0 : 1)}% of gross</span>
                    <span className="tabular-nums">{money(paye)} PAYE</span>
                </div>
                <div
                    className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200"
                    role="img"
                    aria-label={`Take-home ${money(net)} of ${money(gross)} gross; PAYE ${money(paye)}`}
                >
                    <div className="h-full rounded-full bg-[#1078A9]" style={{ width: `${netShare}%` }} />
                </div>
            </div>
        </section>
    );
};

const Figure = ({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) => (
    <div className="border-b border-slate-100 px-6 py-4 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className={cn("mt-1 text-lg font-semibold tabular-nums", strong ? "text-[#0d668f]" : muted ? "text-slate-600" : "text-slate-900")}>{value}</p>
    </div>
);

export default SalaryOverview;
