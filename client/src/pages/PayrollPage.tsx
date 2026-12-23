import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FileText, LayoutDashboard, Plus, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePayrollOverview } from "@/features/payroll/hooks/usePayroll";
import type { Period } from "@/features/payroll/types/payroll.types";
import PayrollOverview from "@/features/payroll/components/overview/PayrollOverview";
import PayrollRuns from "@/features/payroll/components/runs/PayrollRuns";
import RunPayrollDialog from "@/features/payroll/components/runs/RunPayrollDialog";
import PayrollRunDetails from "@/features/payroll/components/run/PayrollRunDetails";
import PayrollPayslips from "@/features/payroll/components/payslips/PayrollPayslips";
import { useGetEmployeesWithSalary } from "@/features/salary/hooks/useGetEmployeesWithSalary";
import EmployeeSalaryStructure from "@/features/salary/components/employeeSalary/EmployeeSalaryStructure";

type Tab = "overview" | "runs" | "salaries" | "payslips";

const TABS: { id: Tab; label: string; icon: typeof Wallet }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "runs", label: "Payroll runs", icon: Wallet },
    { id: "salaries", label: "Salaries", icon: Users },
    { id: "payslips", label: "Payslips", icon: FileText },
];

/* The tab, open run and payslip month live in the URL, so notifications can link straight to them. */
const PayrollPage = () => {
    const [params, setParams] = useSearchParams();
    const { data: overview } = usePayrollOverview();
    // Same query as the unfiltered Salaries list, so the badge matches its "No salary" count.
    const { data: salaryList } = useGetEmployeesWithSalary({ page: 1, department: "all", salaryStatus: "all" });
    const noSalaryToday = salaryList?.summary?.notConfigured ?? 0;
    const [runDialog, setRunDialog] = useState<{ open: boolean; period?: Period }>({ open: false });

    const tab: Tab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as Tab) : "overview";
    const runId = params.get("run");

    const update = useCallback(
        (changes: Record<string, string | null>) =>
            setParams((current) => {
                const next = new URLSearchParams(current);
                for (const [key, value] of Object.entries(changes)) {
                    if (value) next.set(key, value);
                    else next.delete(key);
                }
                return next;
            }),
        [setParams]
    );

    const openRun = (id: string) => update({ tab: "runs", run: id });
    const goTo = (next: Tab) => update({ tab: next, run: null });
    const running = overview?.inProgressPayroll;

    return (
        <div className="space-y-6">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payroll</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Salaries, monthly pay runs and payslips
                        {running && (
                            <>
                                {" · "}
                                <button type="button" onClick={() => openRun(running.id)} className="cursor-pointer font-medium text-[#1078A9] hover:underline">
                                    a payroll is in progress
                                </button>
                            </>
                        )}
                    </p>
                </div>
                {!running && overview?.nextPeriod.canPrepare && (
                    <Button onClick={() => setRunDialog({ open: true, period: overview.nextPeriod })}>
                        <Plus className="size-4" /> Run payroll
                    </Button>
                )}
            </header>

            <nav className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 scrollbar-none [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Payroll sections">
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => goTo(id)}
                        className={cn(
                            "-mb-px inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition",
                            tab === id ? "border-[#1078A9] text-[#0d668f]" : "border-transparent text-slate-500 hover:text-slate-800"
                        )}
                    >
                        <Icon className="size-4" />
                        {label}
                        {id === "runs" && running && <span className="size-2 rounded-full bg-amber-500" aria-label="In progress" />}
                        {id === "salaries" && noSalaryToday > 0 && (
                            <span title="People with no salary set up" className="rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                                {noSalaryToday}
                            </span>
                        )}
                    </button>
                ))}
            </nav>

            {tab === "overview" && (
                <PayrollOverview onOpenRun={openRun} onRunPayroll={(period) => setRunDialog({ open: true, period })} onGoTo={goTo} />
            )}
            {tab === "runs" &&
                (runId ? (
                    <PayrollRunDetails
                        runId={runId}
                        onBack={() => update({ run: null })}
                        onViewPayslips={(id) => update({ tab: "payslips", run: id })}
                        onGoToSalaries={() => goTo("salaries")}
                    />
                ) : (
                    <PayrollRuns onOpenRun={openRun} onRunPayroll={() => setRunDialog({ open: true, period: overview?.nextPeriod })} />
                ))}
            {tab === "salaries" && <EmployeeSalaryStructure />}
            {tab === "payslips" && <PayrollPayslips runId={runId} onRunChange={(id) => update({ run: id })} />}

            <RunPayrollDialog
                open={runDialog.open}
                defaultPeriod={runDialog.period}
                onOpenChange={(open) => setRunDialog((current) => ({ ...current, open }))}
                onCreated={openRun}
            />
        </div>
    );
};

export default PayrollPage;
