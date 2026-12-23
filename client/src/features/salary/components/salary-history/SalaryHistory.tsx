import { ArrowDownRight, ArrowUpRight, ChevronRight, History, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEmployeeSalaryHistory } from "../../hooks/useEmployeeSalaryHistory";
import type { EmployeeSalaryHistory } from "../../types/salary.types";
import { formatDay, money } from "../../utils/salaryUi";

interface SalaryHistoryProps {
    employeeId: string;
    onViewDetails: (salary: EmployeeSalaryHistory) => void;
    /** The current salary, so the timeline can start with it and show the latest change. */
    current?: { annualBaseSalary: number; effectiveDate: string } | null;
}

type Entry = { id: string; annual: number; from: string; to: string | null; record?: EmployeeSalaryHistory };

const Change = ({ now, before }: { now: number; before?: number }) => {
    if (before == null || before <= 0) return <span className="text-xs text-slate-400">First salary</span>;
    const pct = ((now - before) / before) * 100;
    if (Math.abs(pct) < 0.05)
        return (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Minus className="size-3" /> No change
            </span>
        );
    const up = pct > 0;
    const Icon = up ? ArrowUpRight : ArrowDownRight;
    return (
        <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium tabular-nums", up ? "text-emerald-700" : "text-rose-700")}>
            <Icon className="size-3.5" />
            {up ? "+" : ""}
            {pct.toFixed(1)}%
        </span>
    );
};

/** Every salary the person has had, newest first, with the change from the one before. */
const SalaryHistory = ({ employeeId, onViewDetails, current }: SalaryHistoryProps) => {
    const { data: history, isLoading, isError, refetch } = useEmployeeSalaryHistory(employeeId);

    const entries: Entry[] = [
        ...(current ? [{ id: "current", annual: Number(current.annualBaseSalary), from: current.effectiveDate, to: null }] : []),
        ...(history ?? []).map((h) => ({ id: h.id, annual: Number(h.annualBaseSalary), from: h.effectiveDate, to: h.endDate, record: h })),
    ];

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <header className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#1078A9]/10 text-[#1078A9]">
                    <History className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900">Salary history</h3>
                    <p className="text-xs text-slate-500">Every change, newest first</p>
                </div>
                {history && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">{history.length} past</span>}
            </header>

            {isLoading ? (
                <div className="space-y-3 p-6">
                    {[0, 1].map((i) => (
                        <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                    ))}
                </div>
            ) : isError ? (
                <div className="flex items-center justify-between px-6 py-5 text-sm text-rose-700">
                    Couldn't load salary history.
                    <button type="button" onClick={() => void refetch()} className="font-medium underline">
                        Try again
                    </button>
                </div>
            ) : entries.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">No salary records yet.</p>
            ) : (
                <ol className="relative px-6 py-4">
                    {entries.map((entry, index) => {
                        const isCurrent = entry.id === "current";
                        const body = (
                            <>
                                <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                                        <span className="font-semibold text-slate-900 tabular-nums">{money(entry.annual)}</span>
                                        <span className="text-xs text-slate-400">/ year</span>
                                        {isCurrent && <span className="rounded-full bg-[#1078A9]/10 px-2 py-0.5 text-[11px] font-medium text-[#0d668f]">Current</span>}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {formatDay(entry.from)} – {entry.to ? formatDay(entry.to) : "now"}
                                    </p>
                                </div>
                                <Change now={entry.annual} before={entries[index + 1]?.annual} />
                                {entry.record && <ChevronRight className="size-4 shrink-0 text-slate-300 transition group-hover:text-slate-500" />}
                            </>
                        );
                        return (
                            <li key={entry.id} className="relative pl-6">
                                {index < entries.length - 1 && <span className="absolute top-7.5 -bottom-4.5 left-1.25 w-px bg-slate-200" aria-hidden />}
                                <span className={cn("absolute top-4.5 left-0 size-3 rounded-full ring-4 ring-white", isCurrent ? "bg-[#1078A9]" : "bg-slate-300")} aria-hidden />
                                {entry.record ? (
                                    <button
                                        type="button"
                                        onClick={() => onViewDetails(entry.record!)}
                                        className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left transition hover:bg-slate-50"
                                    >
                                        {body}
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-3 py-2.5">{body}</div>
                                )}
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
};

export default SalaryHistory;
