import { Banknote, Download, FileText, Loader2, Receipt, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDownloadPayslip, useMyPayslips } from "../../hooks/usePayroll";
import { formatDate, formatMoney, periodLabel } from "../../utils/payrollFormat";
import { ErrorRow, KpiCard, PanelEmpty } from "../shared/PayrollUi";

/** Your payslips from paid payrolls, newest first. */
const MyPayslips = () => {
    const { data = [], isLoading, isError, refetch } = useMyPayslips();
    const download = useDownloadPayslip();

    if (isError) return <ErrorRow message="Couldn't load your payslips." onRetry={() => void refetch()} />;

    const latest = data[0];
    const year = latest?.year;
    const thisYear = data.filter((p) => p.year === year);
    const sum = (key: "grossPay" | "paye" | "netPay") => thisYear.reduce((total, p) => total + Number(p[key]), 0);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard
                    label="Last net pay"
                    tone="emerald"
                    icon={<Banknote />}
                    loading={isLoading}
                    value={latest ? formatMoney(latest.netPay) : "—"}
                    hint={latest ? periodLabel(latest.year, latest.month) : "No payslips yet"}
                />
                <KpiCard label={`Net pay in ${year ?? "the year"}`} tone="sky" icon={<Wallet />} loading={isLoading} value={formatMoney(sum("netPay"))} hint={`${thisYear.length} ${thisYear.length === 1 ? "payslip" : "payslips"}`} />
                <KpiCard label={`PAYE in ${year ?? "the year"}`} tone="amber" icon={<Receipt />} loading={isLoading} value={formatMoney(sum("paye"))} hint="Tax deducted from your pay" />
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <header className="border-b border-slate-100 px-5 py-4">
                    <h2 className="text-sm font-semibold text-slate-900">Payslips</h2>
                    <p className="text-xs text-slate-500">Download a PDF of any month you've been paid.</p>
                </header>
                {isLoading ? (
                    <div className="space-y-3 p-5">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-12" />
                        ))}
                    </div>
                ) : data.length === 0 ? (
                    <PanelEmpty icon={<FileText />} title="No payslips yet" description="Your payslip appears here after each payday." />
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {data.map((p) => (
                            <li key={p.id} className="flex items-center gap-4 px-5 py-3.5">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#1078A9]/10 text-[#0d668f]">
                                    <FileText className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-slate-900">{periodLabel(p.year, p.month)}</p>
                                    <p className="text-xs text-slate-500">
                                        Paid {formatDate(p.paidAt)} · gross {formatMoney(p.grossPay)} · PAYE {formatMoney(p.paye)}
                                    </p>
                                </div>
                                <div className="hidden text-right sm:block">
                                    <p className="text-sm font-semibold text-slate-900 tabular-nums">{formatMoney(p.netPay)}</p>
                                    <p className="text-xs text-slate-500">Net pay</p>
                                </div>
                                {p.payslipId ? (
                                    <Button variant="outline" size="sm" onClick={() => download.mutate(p.payslipId!)} disabled={download.isPending} aria-label={`Download ${periodLabel(p.year, p.month)} payslip`}>
                                        <Download className="size-4" />
                                        <span className="hidden sm:inline">Download</span>
                                    </Button>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                                        <Loader2 className="size-3.5 animate-spin" /> Being prepared
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
};

export default MyPayslips;
