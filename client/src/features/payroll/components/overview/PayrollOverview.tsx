import type { ReactNode } from "react";
import { ArrowRight, Banknote, BarChart3, CalendarCheck, CreditCard, Landmark, Receipt, TrendingDown, TrendingUp, UserX, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { usePayrollOverview } from "../../hooks/usePayroll";
import type { NamedPerson, Period } from "../../types/payroll.types";
import { formatDate, formatMoney, formatMoneyCompact, percentChange, periodLabel, STATUS_META } from "../../utils/payrollFormat";
import { ErrorRow, KpiCard, Panel, PanelEmpty, PayrollStatusBadge, PayrollStepper } from "../shared/PayrollUi";
import NetPayTrend from "./NetPayTrend";

interface PayrollOverviewProps {
    onOpenRun: (id: string) => void;
    onRunPayroll: (period: Period) => void;
    onGoTo: (tab: "runs" | "salaries" | "payslips") => void;
}

const Change = ({ value }: { value: number | null }) => {
    if (value === null || Math.abs(value) < 0.05) return <span>Same as the month before</span>;
    const up = value > 0;
    return (
        <span className="inline-flex items-center gap-1">
            {up ? <TrendingUp className="size-3.5 text-slate-500" /> : <TrendingDown className="size-3.5 text-slate-500" />}
            {up ? "Up" : "Down"} {Math.abs(value).toFixed(1)}% on the month before
        </span>
    );
};

const PeopleList = ({ people, empty }: { people: NamedPerson[]; empty: string }) =>
    people.length === 0 ? (
        <p className="text-xs text-slate-500">{empty}</p>
    ) : (
        <ul className="flex flex-wrap gap-1.5">
            {people.slice(0, 8).map((p) => (
                <li key={p.id} className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-slate-200">
                    {p.name}
                </li>
            ))}
            {people.length > 8 && <li className="px-1 text-xs text-slate-500">and {people.length - 8} more</li>}
        </ul>
    );

const Fact = ({ label, value }: { label: string; value: ReactNode }) => (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
        <dt className="text-slate-500">{label}</dt>
        <dd className="font-semibold text-slate-900 tabular-nums">{value}</dd>
    </div>
);

const PayrollOverview = ({ onOpenRun, onRunPayroll, onGoTo }: PayrollOverviewProps) => {
    const { data, isLoading, isError, refetch } = usePayrollOverview();

    if (isError) return <ErrorRow message="Couldn't load the payroll overview." onRetry={() => void refetch()} />;

    const latest = data?.latestPayroll;
    const running = data?.inProgressPayroll;
    const readiness = data?.readiness;
    const target = running ?? data?.nextPeriod;

    return (
        <div className="space-y-6">
            {/* What to do next */}
            {isLoading || !data ? (
                <Skeleton className="h-44 rounded-2xl" />
            ) : (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <div className="grid gap-0 lg:grid-cols-5">
                        <div className="space-y-5 p-6 lg:col-span-3">
                            {running ? (
                                <>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payroll in progress</p>
                                        <PayrollStatusBadge status={running.status} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{periodLabel(running.year, running.month)}</h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {STATUS_META[running.status].next}
                                            {running.status !== "DRAFT" &&
                                                ` · ${running.totalEmployees} people · ${formatMoney(running.totalNetPay)} net`}
                                        </p>
                                    </div>
                                    <PayrollStepper status={running.status} />
                                    <Button onClick={() => onOpenRun(running.id)}>
                                        Open payroll <ArrowRight className="size-4" />
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Next payroll</p>
                                    <div>
                                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                                            {periodLabel(data.nextPeriod.year, data.nextPeriod.month)}
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {data.nextPeriod.canPrepare
                                                ? `${readiness?.ready ?? 0} of ${readiness?.employees ?? 0} people can be paid. Calculating takes a few seconds and changes nothing until it's approved.`
                                                : "Payroll can be run up to next month only. Come back closer to the time."}
                                        </p>
                                    </div>
                                    <Button disabled={!data.nextPeriod.canPrepare} onClick={() => onRunPayroll(data.nextPeriod)}>
                                        <CalendarCheck className="size-4" /> Run {periodLabel(data.nextPeriod.year, data.nextPeriod.month)} payroll
                                    </Button>
                                </>
                            )}
                        </div>

                        {/* Readiness for that month */}
                        <div className="space-y-4 border-t border-slate-100 bg-slate-50/70 p-6 lg:col-span-2 lg:border-l lg:border-t-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Before you pay {target ? periodLabel(target.year, target.month) : ""}
                            </p>
                            <div className="space-y-2">
                                <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                                    <UserX className={cn("size-4", readiness?.missingSalary.length ? "text-amber-600" : "text-emerald-600")} />
                                    {readiness?.missingSalary.length
                                        ? `${readiness.missingSalary.length} without a salary (they won't be paid)`
                                        : "Everyone has a salary"}
                                </p>
                                <PeopleList people={readiness?.missingSalary ?? []} empty="Nobody will be left out." />
                                {!!readiness?.missingSalary.length && (
                                    <button type="button" onClick={() => onGoTo("salaries")} className="cursor-pointer text-xs font-medium text-[#1078A9] hover:underline">
                                        Set up salaries
                                    </button>
                                )}
                            </div>
                            <div className="space-y-2">
                                <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                                    <Landmark className={cn("size-4", readiness?.missingBankDetails.length ? "text-amber-600" : "text-emerald-600")} />
                                    {readiness?.missingBankDetails.length
                                        ? `${readiness.missingBankDetails.length} without bank details`
                                        : "Everyone has bank details"}
                                </p>
                                <PeopleList people={readiness?.missingBankDetails ?? []} empty="The bank schedule will be complete." />
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* Last paid run */}
            <div>
                <p className="mb-3 text-sm text-slate-500">
                    {latest ? (
                        <>
                            Last paid · <span className="font-medium text-slate-700">{periodLabel(latest.year, latest.month)}</span>
                            {latest.processedAt && ` · ${formatDate(latest.processedAt)}`}
                        </>
                    ) : (
                        !isLoading && "No payroll has been paid yet."
                    )}
                </p>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        label="Net pay"
                        tone="emerald"
                        icon={<Banknote />}
                        loading={isLoading}
                        value={latest ? formatMoneyCompact(latest.totalNetPay) : "—"}
                        title={latest ? formatMoney(latest.totalNetPay) : undefined}
                        hint={latest ? <Change value={percentChange(latest.totalNetPay, data?.previousPayroll?.totalNetPay)} /> : "What people take home"}
                    />
                    <KpiCard
                        label="Gross pay"
                        tone="violet"
                        icon={<Wallet />}
                        loading={isLoading}
                        value={latest ? formatMoneyCompact(latest.totalGross) : "—"}
                        title={latest ? formatMoney(latest.totalGross) : undefined}
                        hint={latest && Number(latest.totalEarnings) > 0 ? `Includes ${formatMoneyCompact(latest.totalEarnings)} in extra earnings` : "Before tax"}
                    />
                    <KpiCard
                        label="PAYE"
                        tone="amber"
                        icon={<Receipt />}
                        loading={isLoading}
                        value={latest ? formatMoneyCompact(latest.totalPaye) : "—"}
                        title={latest ? formatMoney(latest.totalPaye) : undefined}
                        hint="Tax deducted"
                    />
                    <KpiCard
                        label="People paid"
                        tone="sky"
                        icon={<Users />}
                        loading={isLoading}
                        value={latest?.totalEmployees ?? "—"}
                        hint={latest ? `Average net ${formatMoneyCompact(Number(latest.totalNetPay) / Math.max(1, latest.totalEmployees))}` : undefined}
                    />
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-5">
                <Panel className="xl:col-span-3" icon={<BarChart3 />} title="Net pay by month" description="The last six paid months.">
                    {isLoading ? (
                        <div className="p-5">
                            <Skeleton className="h-44" />
                        </div>
                    ) : data && data.trend.length > 0 ? (
                        <NetPayTrend runs={data.trend} />
                    ) : (
                        <PanelEmpty icon={<BarChart3 />} title="Nothing to show yet" description="Paid months will show here." />
                    )}
                </Panel>

                <div className="space-y-6 xl:col-span-2">
                    <Panel icon={<CreditCard />} title={`${data?.yearToDate.year ?? ""} so far`} description={`${data?.yearToDate.runs ?? 0} paid ${data?.yearToDate.runs === 1 ? "month" : "months"}`}>
                        <dl className="divide-y divide-slate-100 px-5 py-1">
                            <Fact label="Gross pay" value={formatMoney(data?.yearToDate.totalGross)} />
                            <Fact label="PAYE" value={formatMoney(data?.yearToDate.totalPaye)} />
                            <Fact label="Net pay" value={formatMoney(data?.yearToDate.totalNetPay)} />
                        </dl>
                    </Panel>

                    <Panel
                        icon={<CalendarCheck />}
                        title="Recently paid"
                        action={
                            <button type="button" onClick={() => onGoTo("runs")} className="cursor-pointer text-xs font-medium text-[#1078A9] hover:underline">
                                All payrolls
                            </button>
                        }
                    >
                        {data?.recentProcessedPayrolls.length ? (
                            <ul className="divide-y divide-slate-100">
                                {data.recentProcessedPayrolls.map((run) => (
                                    <li key={run.id}>
                                        <button
                                            type="button"
                                            onClick={() => onOpenRun(run.id)}
                                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-slate-50"
                                        >
                                            <span>
                                                <span className="block text-sm font-medium text-slate-900">{periodLabel(run.year, run.month)}</span>
                                                <span className="block text-xs text-slate-500">
                                                    {run.totalEmployees} paid · {formatDate(run.processedAt)}
                                                </span>
                                            </span>
                                            <span className="text-sm font-semibold text-slate-900 tabular-nums">{formatMoney(run.totalNetPay)}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <PanelEmpty title="No paid payrolls yet" />
                        )}
                    </Panel>
                </div>
            </div>
        </div>
    );
};

export default PayrollOverview;
