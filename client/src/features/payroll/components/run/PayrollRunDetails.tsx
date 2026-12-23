import { useState, type ReactNode } from "react";
import {
    AlertTriangle,
    ArrowLeft,
    Banknote,
    Calculator,
    CheckCircle2,
    ChevronRight,
    ClipboardCheck,
    CreditCard,
    Download,
    FileText,
    Landmark,
    Loader2,
    MoreHorizontal,
    Receipt,
    RotateCcw,
    Search,
    ShieldCheck,
    Trash2,
    Users,
    Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ButtonLoader from "@/components/common/ButtonLoader";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
import { errorMessage, useBankSchedule, useGeneratePayslips, usePayrollRun, usePayrollStep } from "../../hooks/usePayroll";
import type { PayrollDetails, PayrollEmployee, PayrollStatus } from "../../types/payroll.types";
import { formatDateTime, formatMoney, formatMoneyCompact, periodLabel, SKIP_REASON, STATUS_META } from "../../utils/payrollFormat";
import { ErrorRow, KpiCard, PanelEmpty, PayrollStatusBadge, PayrollStepper } from "../shared/PayrollUi";
import PayrollEmployeeSheet from "./PayrollEmployeeSheet";

interface PayrollRunDetailsProps {
    runId: string;
    onBack: () => void;
    onViewPayslips: (runId: string) => void;
    onGoToSalaries: () => void;
}

type Step = "calculate" | "review" | "approve" | "reopen" | "process" | "delete";

const PAGE_SIZE = 10;

/** The confirmation for each step: what it does, in plain words. */
const confirmCopy = (step: Step, run: PayrollDetails) => {
    const period = periodLabel(run.year, run.month);
    const totals = `${run.totalEmployees} people · ${formatMoney(run.totalNetPay)} net`;
    switch (step) {
        case "calculate":
            return run.status === "DRAFT"
                ? { title: `Calculate ${period}?`, description: "Works out everyone's pay for the month from their salary.", label: "Calculate", pending: "Calculating…", tone: "primary" as const }
                : { title: `Recalculate ${period}?`, description: "Pay is worked out again from everyone's current salary. Use this after changing a salary.", label: "Recalculate", pending: "Calculating…", tone: "primary" as const };
        case "review":
            return { title: `Mark ${period} as reviewed?`, description: `You've checked the figures (${totals}). Admins will be asked to approve it.`, label: "Mark as reviewed", pending: "Saving…", tone: "primary" as const };
        case "approve":
            return { title: `Approve ${period}?`, description: `${totals}. Once approved you can download the bank schedule and pay.`, label: "Approve payroll", pending: "Approving…", tone: "success" as const };
        case "reopen":
            return { title: `Reopen ${period}?`, description: "It goes back to Calculated so it can be corrected and recalculated. It will need reviewing and approving again.", label: "Reopen", pending: "Reopening…", tone: "warning" as const };
        case "process":
            return { title: `Mark ${period} as paid?`, description: `Do this once the bank transfers have gone out (${totals}). Payslips are created and everyone is told theirs is ready. This can't be undone.`, label: "Mark as paid", pending: "Saving…", tone: "success" as const };
        case "delete":
            return { title: `Delete ${period} payroll?`, description: "The calculation is removed. You can run this month again afterwards.", label: "Delete", pending: "Deleting…", tone: "danger" as const };
    }
};

const PRIMARY: Partial<Record<PayrollStatus, { step: Step; label: string; icon: ReactNode }>> = {
    DRAFT: { step: "calculate", label: "Calculate", icon: <Calculator className="size-4" /> },
    CALCULATED: { step: "review", label: "Mark as reviewed", icon: <ClipboardCheck className="size-4" /> },
    REVIEWED: { step: "approve", label: "Approve", icon: <ShieldCheck className="size-4" /> },
    APPROVED: { step: "process", label: "Mark as paid", icon: <CreditCard className="size-4" /> },
};

const Notice = ({ tone, icon, children, action }: { tone: "amber" | "sky" | "rose" | "emerald"; icon: ReactNode; children: ReactNode; action?: ReactNode }) => {
    const tones = {
        amber: "border-amber-200 bg-amber-50 text-amber-900",
        sky: "border-sky-200 bg-sky-50 text-sky-900",
        rose: "border-rose-200 bg-rose-50 text-rose-900",
        emerald: "border-emerald-200 bg-emerald-50 text-emerald-900",
    };
    return (
        <div className={cn("flex flex-col gap-3 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between", tones[tone])}>
            <div className="flex items-start gap-2.5">
                <span className="mt-0.5 shrink-0 [&_svg]:size-4">{icon}</span>
                <div className="min-w-0">{children}</div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
};

const PayrollRunDetails = ({ runId, onBack, onViewPayslips, onGoToSalaries }: PayrollRunDetailsProps) => {
    const user = useAuthStore((state) => state.user);
    const [search, setSearch] = useState("");
    const [department, setDepartment] = useState("");
    const [page, setPage] = useState(1);
    const debounced = useDebouncedValue(search.trim(), 300);
    const [selected, setSelected] = useState<PayrollEmployee | null>(null);
    const [confirm, setConfirm] = useState<Step | null>(null);
    const [stepError, setStepError] = useState<string | null>(null);

    const { data: run, isLoading, isError, refetch, isFetching } = usePayrollRun(runId, {
        page,
        limit: PAGE_SIZE,
        ...(debounced && { search: debounced }),
        ...(department && { department }),
    });
    const step = usePayrollStep();
    const generate = useGeneratePayslips();
    const bank = useBankSchedule();

    if (isError) {
        return (
            <div className="space-y-4">
                <BackLink onBack={onBack} />
                <ErrorRow message="Couldn't load this payroll. It may have been deleted." onRetry={() => void refetch()} />
            </div>
        );
    }
    if (isLoading || !run) {
        return (
            <div className="space-y-4">
                <BackLink onBack={onBack} />
                <Skeleton className="h-40 rounded-2xl" />
                <Skeleton className="h-64 rounded-2xl" />
            </div>
        );
    }

    const period = periodLabel(run.year, run.month);
    const primary = PRIMARY[run.status];
    const reviewedByMe = run.status === "REVIEWED" && user?.role !== "admin" && run.reviewedBy === user?.id;
    const canRecalculate = run.status === "DRAFT" || run.status === "CALCULATED";
    const canReopen = run.status === "REVIEWED" || run.status === "APPROVED";
    const canDelete = run.status === "DRAFT" || run.status === "CALCULATED";
    const canBankSchedule = run.status === "APPROVED" || run.status === "PROCESSED";
    const lastDay = new Date(Date.UTC(run.year, run.month, 0)).getUTCDate();
    const copy = confirm ? confirmCopy(confirm, run) : null;

    const by = (name: string | null, at: string | null) => (name ? `${name} · ${formatDateTime(at)}` : formatDateTime(at));

    const openConfirm = (next: Step) => {
        setStepError(null);
        setConfirm(next);
    };

    const runStep = async () => {
        if (!confirm) return false;
        try {
            await step.mutateAsync({ step: confirm, id: run.id });
            if (confirm === "delete") onBack();
            return true;
        } catch (error) {
            setStepError(errorMessage(error));
            return false;
        }
    };

    const generating = run.status === "PROCESSED" && run.payslips.pending > 0;

    return (
        <div className="space-y-6">
            <BackLink onBack={onBack} />

            {/* Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-2xl font-bold tracking-tight text-slate-900">{period}</h2>
                            <PayrollStatusBadge status={run.status} />
                        </div>
                        <p className="mt-1 text-sm text-slate-500">
                            Pay period 1 – {lastDay} {period} · {STATUS_META[run.status].next}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {canBankSchedule && (
                            <Button variant="outline" onClick={() => bank.mutate(run.id)} disabled={bank.isPending}>
                                {bank.isPending ? <Loader2 className="size-4 animate-spin" /> : <Landmark className="size-4" />} Bank schedule
                            </Button>
                        )}
                        {run.status === "PROCESSED" && (
                            <Button onClick={() => onViewPayslips(run.id)}>
                                <FileText className="size-4" /> Payslips
                            </Button>
                        )}
                        {primary && (
                            <Button onClick={() => openConfirm(primary.step)} disabled={reviewedByMe && primary.step === "approve"}>
                                {primary.icon} {primary.label}
                            </Button>
                        )}
                        {(canRecalculate || canReopen || canDelete) && (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" aria-label="More actions">
                                        <MoreHorizontal className="size-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    {run.status === "CALCULATED" && (
                                        <DropdownMenuItem onClick={() => openConfirm("calculate")}>
                                            <Calculator className="size-4" /> Recalculate
                                        </DropdownMenuItem>
                                    )}
                                    {canReopen && (
                                        <DropdownMenuItem onClick={() => openConfirm("reopen")}>
                                            <RotateCcw className="size-4" /> Reopen for changes
                                        </DropdownMenuItem>
                                    )}
                                    {canDelete && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem onClick={() => openConfirm("delete")} className="text-rose-600 focus:text-rose-700">
                                                <Trash2 className="size-4" /> Delete payroll
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                </div>

                <div className="mt-6">
                    <PayrollStepper
                        status={run.status}
                        people={{
                            CALCULATED: by(run.preparedByName, run.preparedAt),
                            REVIEWED: by(run.reviewedByName, run.reviewedAt),
                            APPROVED: by(run.approvedByName, run.approvedAt),
                            PROCESSED: by(run.processedByName, run.processedAt),
                        }}
                    />
                </div>
            </section>

            {/* Things to know */}
            <div className="space-y-3">
                {reviewedByMe && (
                    <Notice tone="sky" icon={<ShieldCheck />}>
                        You reviewed this payroll, so another HR colleague or an admin needs to approve it. They've been notified.
                    </Notice>
                )}
                {run.skippedEmployees.length > 0 && run.status !== "PROCESSED" && (
                    <Notice
                        tone="amber"
                        icon={<AlertTriangle />}
                        action={
                            <Button size="sm" variant="outline" onClick={onGoToSalaries}>
                                Set up salaries
                            </Button>
                        }
                    >
                        <p className="font-medium">
                            {run.skippedEmployees.length} {run.skippedEmployees.length === 1 ? "person isn't" : "people aren't"} in this payroll
                        </p>
                        <ul className="mt-1 space-y-0.5 text-xs">
                            {run.skippedEmployees.map((s) => (
                                <li key={s.employeeId}>
                                    {s.employeeName} — {SKIP_REASON[s.reason]}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-1.5 text-xs">Add their salary, then recalculate (reopen it first if it's already reviewed).</p>
                    </Notice>
                )}
                {run.missingBankDetails > 0 && run.status !== "PROCESSED" && run.status !== "DRAFT" && (
                    <Notice tone="amber" icon={<Landmark />}>
                        {run.missingBankDetails} {run.missingBankDetails === 1 ? "person has" : "people have"} no bank details. Add them on their profile before paying.
                    </Notice>
                )}
                {run.status === "APPROVED" && (
                    <Notice tone="sky" icon={<Landmark />}>
                        Download the bank schedule, make the transfers, then mark the payroll as paid.
                    </Notice>
                )}
                {generating && (
                    <Notice tone="sky" icon={<Loader2 className="animate-spin" />}>
                        Creating payslips… {run.payslips.generated} of {run.totalEmployees} ready.
                    </Notice>
                )}
                {run.status === "PROCESSED" && run.payslips.failed > 0 && !generating && (
                    <Notice
                        tone="rose"
                        icon={<AlertTriangle />}
                        action={
                            <Button size="sm" variant="outline" onClick={() => generate.mutate(run.id)} disabled={generate.isPending}>
                                {generate.isPending ? <ButtonLoader text="Retrying…" /> : "Try again"}
                            </Button>
                        }
                    >
                        {run.payslips.failed} payslip(s) couldn't be created.
                    </Notice>
                )}
                {run.status === "PROCESSED" && run.payslips.failed === 0 && !generating && (
                    <Notice tone="emerald" icon={<CheckCircle2 />}>
                        Paid on {formatDateTime(run.processedAt)}. All {run.payslips.generated} payslips are ready and employees can download theirs.
                    </Notice>
                )}
            </div>

            {/* Totals */}
            {run.status !== "DRAFT" && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard label="Gross pay" tone="violet" icon={<Wallet />} value={formatMoneyCompact(run.totalGross)} title={formatMoney(run.totalGross)} hint={formatMoney(run.totalGross)} />
                    <KpiCard
                        label="Extra earnings"
                        tone="sky"
                        icon={<Banknote />}
                        value={formatMoneyCompact(run.totalEarnings)}
                        title={formatMoney(run.totalEarnings)}
                        hint={run.month === 12 ? "Includes the 13th Month" : "Bonuses and allowances"}
                    />
                    <KpiCard label="PAYE" tone="amber" icon={<Receipt />} value={formatMoneyCompact(run.totalPaye)} title={formatMoney(run.totalPaye)} hint={formatMoney(run.totalPaye)} />
                    <KpiCard label="Net pay" tone="emerald" icon={<Users />} value={formatMoneyCompact(run.totalNetPay)} title={formatMoney(run.totalNetPay)} hint={`${run.totalEmployees} people`} />
                </div>
            )}

            {/* People */}
            <section className={cn("overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs", isFetching && "opacity-90")}>
                <header className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-sm font-semibold text-slate-900">People in this payroll</h3>
                        <p className="text-xs text-slate-500">Select someone to see their pay line by line.</p>
                    </div>
                    <div className="flex gap-2">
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
                                className="h-9 w-full pl-9 sm:w-56"
                            />
                        </div>
                        {run.departments.length > 1 && (
                            <select
                                aria-label="Department"
                                value={department}
                                onChange={(event) => {
                                    setDepartment(event.target.value);
                                    setPage(1);
                                }}
                                className="h-9 max-w-40 rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
                            >
                                <option value="">All departments</option>
                                {run.departments.map((d) => (
                                    <option key={d} value={d}>
                                        {d}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                </header>

                {run.status === "DRAFT" ? (
                    <PanelEmpty
                        icon={<Calculator />}
                        title="Not calculated yet"
                        description="Calculate this payroll to see everyone's pay."
                        action={
                            <Button size="sm" onClick={() => openConfirm("calculate")}>
                                <Calculator className="size-4" /> Calculate
                            </Button>
                        }
                    />
                ) : run.employees.length === 0 ? (
                    <PanelEmpty icon={<Search />} title="No one matches" description="Try a different name or department." />
                ) : (
                    <>
                        <div className="hidden grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] gap-4 bg-slate-50/70 px-5 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 md:grid">
                            <span>Person</span>
                            <span className="text-right">Gross</span>
                            <span className="text-right">PAYE</span>
                            <span className="text-right">Net pay</span>
                            <span className="w-4" />
                        </div>
                        <ul className="divide-y divide-slate-100">
                            {run.employees.map((e) => {
                                const [first = "", ...rest] = e.employeeName.split(" ");
                                return (
                                    <li key={e.id}>
                                        <button
                                            type="button"
                                            onClick={() => setSelected(e)}
                                            className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3 text-left transition hover:bg-slate-50 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]"
                                        >
                                            <span className="flex min-w-0 items-center gap-3">
                                                <PersonAvatar firstName={first} lastName={rest.join(" ")} avatarUrl={e.employee?.avatar_url} size="md" />
                                                <span className="min-w-0">
                                                    <span className="flex items-center gap-1.5 truncate text-sm font-medium text-slate-900">
                                                        {e.employeeName}
                                                        {e.employee && !e.employee.has_bank_details && (
                                                            <Landmark className="size-3.5 shrink-0 text-amber-600" aria-label="No bank details" />
                                                        )}
                                                        {e.payslip?.status === "GENERATED" && <Download className="size-3.5 shrink-0 text-emerald-600" aria-label="Payslip ready" />}
                                                    </span>
                                                    <span className="block truncate text-xs text-slate-500">
                                                        {[e.jobTitle, e.departmentNames.join(", ")].filter(Boolean).join(" · ") || e.employeeNumber || "—"}
                                                    </span>
                                                </span>
                                            </span>
                                            <span className="hidden text-right text-sm text-slate-700 tabular-nums md:block">{formatMoney(e.grossPay)}</span>
                                            <span className="hidden text-right text-sm text-slate-700 tabular-nums md:block">{formatMoney(e.paye)}</span>
                                            <span className="text-right text-sm font-semibold text-slate-900 tabular-nums">{formatMoney(e.netPay)}</span>
                                            <ChevronRight className="hidden size-4 text-slate-300 md:block" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        {run.pagination.totalPages > 1 && (
                            <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                                <span>
                                    {run.pagination.total} people · page {page} of {run.pagination.totalPages}
                                </span>
                                <div className="flex gap-1">
                                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                                        Previous
                                    </Button>
                                    <Button variant="outline" size="sm" disabled={page >= run.pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                                        Next
                                    </Button>
                                </div>
                            </footer>
                        )}
                    </>
                )}
            </section>

            <PayrollEmployeeSheet employee={selected} period={run} onClose={() => setSelected(null)} />

            {copy && (
                <ConfirmDialog
                    open={Boolean(confirm)}
                    onOpenChange={(open) => !open && setConfirm(null)}
                    tone={copy.tone}
                    title={copy.title}
                    description={copy.description}
                    confirmLabel={copy.label}
                    pendingLabel={copy.pending}
                    isPending={step.isPending}
                    onConfirm={runStep}
                >
                    {stepError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{stepError}</p>}
                </ConfirmDialog>
            )}
        </div>
    );
};

const BackLink = ({ onBack }: { onBack: () => void }) => (
    <button type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="size-4" /> All payrolls
    </button>
);

export default PayrollRunDetails;
