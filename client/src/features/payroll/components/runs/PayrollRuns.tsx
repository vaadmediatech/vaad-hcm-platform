import { useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, ChevronRight as Go, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePayrollList } from "../../hooks/usePayroll";
import type { PayrollListItem, PayrollStatus } from "../../types/payroll.types";
import { formatDate, formatMoney, periodLabel, STATUS_META } from "../../utils/payrollFormat";
import { ErrorRow, PanelEmpty, PayrollStatusBadge, PayrollStepper } from "../shared/PayrollUi";

interface PayrollRunsProps {
    onOpenRun: (id: string) => void;
    onRunPayroll: () => void;
}

const FILTERS: { id: PayrollStatus | "all"; label: string }[] = [
    { id: "all", label: "All" },
    { id: "CALCULATED", label: "To review" },
    { id: "REVIEWED", label: "To approve" },
    { id: "APPROVED", label: "To pay" },
    { id: "PROCESSED", label: "Paid" },
];

const PAGE_SIZE = 10;

const RunRow = ({ run, onOpen }: { run: PayrollListItem; onOpen: () => void }) => (
    <li>
        <button
            type="button"
            onClick={onOpen}
            className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
        >
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{periodLabel(run.year, run.month)}</span>
                    <PayrollStatusBadge status={run.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                    {run.status === "PROCESSED" ? `Paid ${formatDate(run.processedAt)}` : STATUS_META[run.status].next}
                    {run.skippedCount > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 text-amber-700">
                            <AlertTriangle className="size-3" /> {run.skippedCount} left out
                        </span>
                    )}
                </p>
            </div>
            <div className="hidden lg:block">
                <PayrollStepper status={run.status} compact />
            </div>
            <div className="hidden text-right lg:block">
                <p className="text-sm font-semibold text-slate-900 tabular-nums">{run.status === "DRAFT" ? "—" : formatMoney(run.totalNetPay)}</p>
                <p className="text-xs text-slate-500">{run.totalEmployees} people · net</p>
            </div>
            <div className="flex items-center gap-3">
                <p className="text-right text-sm font-semibold text-slate-900 tabular-nums lg:hidden">{run.status === "DRAFT" ? "—" : formatMoney(run.totalNetPay)}</p>
                <Go className="size-4 text-slate-300" />
            </div>
        </button>
    </li>
);

const PayrollRuns = ({ onOpenRun, onRunPayroll }: PayrollRunsProps) => {
    const [status, setStatus] = useState<PayrollStatus | "all">("all");
    const [year, setYear] = useState<number | "all">("all");
    const [page, setPage] = useState(1);

    const { data, isLoading, isError, refetch, isFetching } = usePayrollList({
        page,
        limit: PAGE_SIZE,
        ...(status !== "all" && { status }),
        ...(year !== "all" && { year }),
    });

    const runs = data?.payrolls ?? [];
    const pages = data?.pagination.totalPages ?? 1;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Filter payrolls">
                        {FILTERS.map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                role="tab"
                                aria-selected={status === f.id}
                                onClick={() => {
                                    setStatus(f.id);
                                    setPage(1);
                                }}
                                className={cn(
                                    "shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition",
                                    status === f.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                                )}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                    {(data?.years.length ?? 0) > 1 && (
                        <select
                            aria-label="Year"
                            value={year}
                            onChange={(event) => {
                                setYear(event.target.value === "all" ? "all" : Number(event.target.value));
                                setPage(1);
                            }}
                            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
                        >
                            <option value="all">All years</option>
                            {data!.years.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    )}
                </div>
                <Button onClick={onRunPayroll}>
                    <Plus className="size-4" /> Run payroll
                </Button>
            </div>

            {isError ? (
                <ErrorRow message="Couldn't load payrolls." onRetry={() => void refetch()} />
            ) : (
                <section className={cn("overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs", isFetching && !isLoading && "opacity-70")}>
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-14" />
                            ))}
                        </div>
                    ) : runs.length === 0 ? (
                        <PanelEmpty
                            icon={<Wallet />}
                            title={status === "all" ? "No payrolls yet" : "Nothing here"}
                            description={status === "all" ? "Run payroll for a month to work out everyone's pay." : "No payrolls match this filter."}
                            action={
                                status === "all" ? (
                                    <Button size="sm" onClick={onRunPayroll}>
                                        <Plus className="size-4" /> Run payroll
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {runs.map((run) => (
                                <RunRow key={run.id} run={run} onOpen={() => onOpenRun(run.id)} />
                            ))}
                        </ul>
                    )}

                    {pages > 1 && (
                        <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                            <span>
                                Page {page} of {pages}
                            </span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                                    <ChevronLeft className="size-4" />
                                </Button>
                                <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                                    <ChevronRight className="size-4" />
                                </Button>
                            </div>
                        </footer>
                    )}
                </section>
            )}
        </div>
    );
};

export default PayrollRuns;
