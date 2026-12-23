import { useState } from "react";
import type { PayrollSummary } from "../../types/payroll.types";
import { formatMoney, formatMoneyCompact, periodLabel, shortMonth } from "../../utils/payrollFormat";

/*
 * Net pay per paid month: one series, so no legend. Columns grow from one baseline,
 * capped at 24px with a 4px rounded top. The latest month carries its value; the
 * others show theirs on hover or keyboard focus. A table repeats the numbers for
 * screen readers.
 */

const SERIES = "#257de0";
const PLOT_HEIGHT = 140;

const NetPayTrend = ({ runs }: { runs: PayrollSummary[] }) => {
    const [active, setActive] = useState<string | null>(null);
    const max = Math.max(...runs.map((r) => Number(r.totalNetPay)), 1);
    const latest = runs[runs.length - 1];

    return (
        <figure className="px-5 pb-5 pt-4">
            <div className="relative flex items-end gap-2 border-b border-slate-200" style={{ height: PLOT_HEIGHT + 28 }}>
                {runs.map((run) => {
                    const value = Number(run.totalNetPay);
                    const height = Math.max(4, Math.round((value / max) * PLOT_HEIGHT));
                    const isLatest = run.id === latest?.id;
                    const isActive = active === run.id;
                    const label = periodLabel(run.year, run.month);

                    return (
                        <div
                            key={run.id}
                            tabIndex={0}
                            aria-label={`${label}: net pay ${formatMoney(run.totalNetPay)}, ${run.totalEmployees} people`}
                            onMouseEnter={() => setActive(run.id)}
                            onMouseLeave={() => setActive(null)}
                            onFocus={() => setActive(run.id)}
                            onBlur={() => setActive(null)}
                            // The hover target is the whole column slot, bigger than the bar.
                            className="relative flex h-full flex-1 cursor-default flex-col items-center justify-end outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-[#1078A9]/40"
                        >
                            {(isLatest || isActive) && (
                                <span className="mb-1.5 text-[11px] font-semibold text-slate-700 tabular-nums">{formatMoneyCompact(run.totalNetPay)}</span>
                            )}
                            <span
                                className="block w-full max-w-6 rounded-t transition-opacity"
                                style={{ height, background: SERIES, opacity: active && !isActive ? 0.45 : 1 }}
                            />

                            {isActive && (
                                <div
                                    role="tooltip"
                                    className="pointer-events-none absolute bottom-full z-10 mb-2 w-48 rounded-lg border border-slate-200 bg-white p-3 text-left shadow-lg"
                                >
                                    <p className="text-xs font-semibold text-slate-900">{label}</p>
                                    <dl className="mt-2 space-y-1 text-[11px]">
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-slate-500">Net pay</dt>
                                            <dd className="font-semibold text-slate-900 tabular-nums">{formatMoney(run.totalNetPay)}</dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-slate-500">Gross</dt>
                                            <dd className="text-slate-700 tabular-nums">{formatMoney(run.totalGross)}</dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-slate-500">PAYE</dt>
                                            <dd className="text-slate-700 tabular-nums">{formatMoney(run.totalPaye)}</dd>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <dt className="text-slate-500">People paid</dt>
                                            <dd className="text-slate-700 tabular-nums">{run.totalEmployees}</dd>
                                        </div>
                                    </dl>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 flex gap-2" aria-hidden="true">
                {runs.map((run) => (
                    <span key={run.id} className="flex-1 text-center text-[11px] text-slate-500">
                        {shortMonth(run.month)}
                        {runs.some((r) => r.year !== run.year) && <span className="block text-[10px] text-slate-400">{run.year}</span>}
                    </span>
                ))}
            </div>

            <table className="sr-only">
                <caption>Net pay by month</caption>
                <thead>
                    <tr>
                        <th scope="col">Month</th>
                        <th scope="col">Net pay</th>
                        <th scope="col">Gross</th>
                        <th scope="col">People paid</th>
                    </tr>
                </thead>
                <tbody>
                    {runs.map((run) => (
                        <tr key={run.id}>
                            <th scope="row">{periodLabel(run.year, run.month)}</th>
                            <td>{formatMoney(run.totalNetPay)}</td>
                            <td>{formatMoney(run.totalGross)}</td>
                            <td>{run.totalEmployees}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
};

export default NetPayTrend;
