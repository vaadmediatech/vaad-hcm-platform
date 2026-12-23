import type { ReactNode } from "react";
import { Download, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import PersonAvatar from "@/components/common/PersonAvatar";
import ButtonLoader from "@/components/common/ButtonLoader";
import { useDownloadPayslip } from "../../hooks/usePayroll";
import type { PayrollEmployee } from "../../types/payroll.types";
import { FREQUENCY_LABEL, formatMoney, periodLabel } from "../../utils/payrollFormat";

interface PayrollEmployeeSheetProps {
    employee: PayrollEmployee | null;
    period: { month: number; year: number };
    onClose: () => void;
}

const Line = ({ label, hint, amount, strong }: { label: ReactNode; hint?: ReactNode; amount: string; strong?: boolean }) => (
    <div className={strong ? "flex items-baseline justify-between gap-4 border-t border-slate-200 pt-2.5" : "flex items-baseline justify-between gap-4"}>
        <span className={strong ? "text-sm font-semibold text-slate-900" : "text-sm text-slate-600"}>
            {label}
            {hint && <span className="ml-1.5 text-xs text-slate-400">{hint}</span>}
        </span>
        <span className={strong ? "text-sm font-semibold text-slate-900 tabular-nums" : "text-sm text-slate-800 tabular-nums"}>{formatMoney(amount)}</span>
    </div>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
        {children}
    </section>
);

/** One person's pay for the month, line by line. */
const PayrollEmployeeSheet = ({ employee, period, onClose }: PayrollEmployeeSheetProps) => {
    const download = useDownloadPayslip();
    const [first = "", ...rest] = employee?.employeeName.split(" ") ?? [];

    return (
        <Sheet open={Boolean(employee)} onOpenChange={(open) => !open && onClose()}>
            <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
                {employee && (
                    <>
                        <SheetHeader className="border-b border-slate-100 p-5 pr-12">
                            <div className="flex items-center gap-3">
                                <PersonAvatar firstName={first} lastName={rest.join(" ")} avatarUrl={employee.employee?.avatar_url} size="lg" />
                                <div className="min-w-0">
                                    <SheetTitle className="truncate text-base">{employee.employeeName}</SheetTitle>
                                    <SheetDescription className="truncate">
                                        {[employee.jobTitle, employee.employeeNumber].filter(Boolean).join(" · ") || periodLabel(period.year, period.month)}
                                    </SheetDescription>
                                </div>
                            </div>
                        </SheetHeader>

                        <div className="flex-1 space-y-6 overflow-y-auto p-5">
                            <div className="rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-100">
                                <p className="text-xs font-medium text-emerald-800">Net pay · {periodLabel(period.year, period.month)}</p>
                                <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums">{formatMoney(employee.netPay)}</p>
                            </div>

                            <Section title="Salary">
                                {employee.components.map((c) => (
                                    <Line key={c.id} label={c.name} hint={`${Number(c.percentage)}%`} amount={c.monthlyAmount} />
                                ))}
                                <Line label="Monthly gross" amount={employee.monthlyGross} strong />
                            </Section>

                            {employee.earnings.length > 0 && (
                                <Section title="Extra earnings">
                                    {employee.earnings.map((e) => (
                                        <Line key={e.id} label={e.name} hint={FREQUENCY_LABEL[e.frequency]} amount={e.amount} />
                                    ))}
                                    <Line label="Gross pay" amount={employee.grossPay} strong />
                                </Section>
                            )}

                            <Section title="Deductions">
                                <Line label="PAYE" amount={employee.paye} />
                                {Number(employee.otherDeductions) > 0 && <Line label="Other deductions" amount={employee.otherDeductions} />}
                                <Line label="Net pay" amount={employee.netPay} strong />
                            </Section>

                            <p className="text-xs text-slate-500">
                                Annual base salary {formatMoney(employee.annualBaseSalary)}
                                {employee.departmentNames.length > 0 && ` · ${employee.departmentNames.join(", ")}`}
                            </p>

                            {employee.employee && !employee.employee.has_bank_details && (
                                <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-900 ring-1 ring-amber-100">
                                    <Landmark className="mt-0.5 size-3.5 shrink-0" />
                                    No bank details on their profile. Add them before paying, or the bank schedule will have a gap.
                                </p>
                            )}
                        </div>

                        {employee.payslip?.status === "GENERATED" && (
                            <div className="border-t border-slate-100 p-4">
                                <Button className="w-full" variant="outline" onClick={() => download.mutate(employee.payslip!.id)} disabled={download.isPending}>
                                    {download.isPending ? <ButtonLoader text="Preparing…" /> : (
                                        <>
                                            <Download className="size-4" /> Download payslip
                                        </>
                                    )}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
};

export default PayrollEmployeeSheet;
