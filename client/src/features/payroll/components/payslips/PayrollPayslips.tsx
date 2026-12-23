import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Download, FileText, Loader2, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import ButtonLoader from "@/components/common/ButtonLoader";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { useDownloadPayslip, useGeneratePayslips, usePayrollList, usePayrollPayslips } from "../../hooks/usePayroll";
import type { PayslipRowStatus } from "../../types/payroll.types";
import { formatDate, formatMoney, periodLabel } from "../../utils/payrollFormat";
import { ErrorRow, PanelEmpty } from "../shared/PayrollUi";

interface PayrollPayslipsProps {
    /** The paid run to show; the latest when left out. */
    runId: string | null;
    onRunChange: (id: string) => void;
}

const PAGE_SIZE = 20;

const STATE: Record<PayslipRowStatus, { label: string; className: string }> = {
    READY: { label: "Ready", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
    FAILED: { label: "Failed", className: "bg-rose-50 text-rose-800 ring-rose-200" },
    NOT_CREATED: { label: "Being created", className: "bg-slate-100 text-slate-600 ring-slate-200" },
};

const PayrollPayslips = ({ runId, onRunChange }: PayrollPayslipsProps) => {
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const debounced = useDebouncedValue(search.trim(), 300);

    const paid = usePayrollList({ page: 1, limit: 100, status: "PROCESSED" });
    const runs = paid.data?.payrolls ?? [];
    const current = runs.find((r) => r.id === runId) ?? runs[0];

    const { data, isLoading, isError, refetch } = usePayrollPayslips(current?.id, {
        page,
        limit: PAGE_SIZE,
        ...(debounced && { search: debounced }),
    });
    const generate = useGeneratePayslips();
    const download = useDownloadPayslip();

    if (paid.isLoading) return <Skeleton className="h-64 rounded-2xl" />;
    if (paid.isError) return <ErrorRow message="Couldn't load payslips." onRetry={() => void paid.refetch()} />;
    if (!current) {
        return (
            <section className="rounded-2xl border border-dashed border-slate-300 bg-white">
                <PanelEmpty icon={<FileText />} title="No payslips yet" description="Payslips are created when a payroll is marked as paid." />
            </section>
        );
    }

    const summary = data?.summary;
    const needsGenerating = (summary?.failed ?? 0) > 0;
    const inProgress = (summary?.missing ?? 0) > 0;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <select
                        aria-label="Payroll month"
                        value={current.id}
                        onChange={(event) => {
                            onRunChange(event.target.value);
                            setPage(1);
                        }}
                        className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium"
                    >
                        {runs.map((r) => (
                            <option key={r.id} value={r.id}>
                                {periodLabel(r.year, r.month)}
                            </option>
                        ))}
                    </select>
                    <span className="text-xs text-slate-500">Paid {formatDate(current.processedAt)}</span>
                </div>
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Search people"
                        aria-label="Search people"
                        className="h-10 w-full pl-9 sm:w-64"
                    />
                </div>
            </div>

            {summary && (
                <div
                    className={cn(
                        "flex flex-col gap-3 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between",
                        needsGenerating ? "border-rose-200 bg-rose-50 text-rose-900" : inProgress ? "border-sky-200 bg-sky-50 text-sky-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"
                    )}
                >
                    <p className="flex items-center gap-2">
                        {needsGenerating ? <AlertTriangle className="size-4" /> : inProgress ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                        {needsGenerating
                            ? `${summary.failed} of ${summary.total} payslips couldn't be created.`
                            : inProgress
                              ? `Creating payslips… ${summary.ready} of ${summary.total} ready.`
                              : `All ${summary.total} payslips are ready. Employees can download theirs from My Payslips.`}
                    </p>
                    {needsGenerating && (
                        <Button size="sm" variant="outline" onClick={() => generate.mutate(current.id)} disabled={generate.isPending}>
                            {generate.isPending ? <ButtonLoader text="Retrying…" /> : (
                                <>
                                    <RefreshCw className="size-4" /> Try again
                                </>
                            )}
                        </Button>
                    )}
                </div>
            )}

            {isError ? (
                <ErrorRow message="Couldn't load payslips." onRetry={() => void refetch()} />
            ) : (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    {isLoading || !data ? (
                        <div className="space-y-3 p-5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-12" />
                            ))}
                        </div>
                    ) : data.payslips.length === 0 ? (
                        <PanelEmpty icon={<Search />} title="No one matches" />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {data.payslips.map((p) => (
                                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-slate-200">
                                        <FileText className="size-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-900">{p.employeeName}</p>
                                        <p className="truncate text-xs text-slate-500">
                                            {[p.employeeNumber, p.jobTitle].filter(Boolean).join(" · ") || p.employeeEmail}
                                        </p>
                                    </div>
                                    <span className="hidden text-sm font-semibold text-slate-900 tabular-nums sm:block">{formatMoney(p.netPay)}</span>
                                    <span className={cn("hidden rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset md:inline-flex", STATE[p.status].className)} title={p.failureReason ?? undefined}>
                                        {STATE[p.status].label}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={!p.payslipId || p.status !== "READY" || download.isPending}
                                        onClick={() => p.payslipId && download.mutate(p.payslipId)}
                                        aria-label={`Download ${p.employeeName}'s payslip`}
                                    >
                                        <Download className="size-4" />
                                        <span className="hidden sm:inline">Download</span>
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {data && data.pagination.totalPages > 1 && (
                        <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                            <span>
                                Page {page} of {data.pagination.totalPages}
                            </span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
                                    <ChevronLeft className="size-4" />
                                </Button>
                                <Button variant="outline" size="sm" disabled={page >= data.pagination.totalPages} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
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

export default PayrollPayslips;
