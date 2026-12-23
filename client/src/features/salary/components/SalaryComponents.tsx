import { Layers } from "lucide-react";
import type { SalaryComponent } from "@/features/salary/types/salary.types";
import { money } from "../utils/salaryUi";

interface SalaryComponentsProps {
    components: SalaryComponent[];
}

/** How the annual base splits into Basic and allowances, each with its share drawn as a bar. */
const SalaryComponents = ({ components }: SalaryComponentsProps) => {
    const sorted = [...components].sort((a, b) => Number(b.percentage) - Number(a.percentage));
    const total = sorted.reduce((sum, c) => sum + Number(c.annualAmount), 0);
    const maxShare = Math.max(1, ...sorted.map((c) => Number(c.percentage)));

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <header className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#1078A9]/10 text-[#1078A9]">
                    <Layers className="size-4" />
                </span>
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900">Salary breakdown</h3>
                    <p className="text-xs text-slate-500">How the base salary is split</p>
                </div>
            </header>

            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem_8rem] gap-4 bg-slate-50/70 px-6 py-2 text-[11px] font-medium tracking-wide text-slate-500 uppercase sm:grid">
                <span>Component</span>
                <span>Share</span>
                <span className="text-right">Monthly</span>
                <span className="text-right">Yearly</span>
            </div>

            <ul className="divide-y divide-slate-100">
                {sorted.map((c) => {
                    const share = Number(c.percentage);
                    return (
                        <li key={c.id} className="grid grid-cols-2 gap-x-4 gap-y-1.5 px-6 py-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem_8rem] sm:items-center">
                            <span className="truncate text-sm font-medium text-slate-800">{c.name}</span>
                            <span className="col-span-2 row-start-2 flex items-center gap-2 sm:col-span-1 sm:row-start-auto">
                                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                    <span className="block h-full rounded-full bg-[#1078A9]" style={{ width: `${(share / maxShare) * 100}%` }} />
                                </span>
                                <span className="w-9 text-right text-xs font-medium text-slate-600 tabular-nums">{share}%</span>
                            </span>
                            <span className="hidden text-right text-sm text-slate-600 tabular-nums sm:block">{money(Number(c.annualAmount) / 12)}</span>
                            <span className="text-right text-sm font-semibold text-slate-900 tabular-nums">{money(c.annualAmount)}</span>
                        </li>
                    );
                })}
            </ul>

            <footer className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-6 py-3 text-sm">
                <span className="font-medium text-slate-700">Total</span>
                <span className="flex gap-6 tabular-nums">
                    <span className="hidden text-slate-600 sm:inline">{money(total / 12)} / month</span>
                    <span className="font-semibold text-slate-900">{money(total)}</span>
                </span>
            </footer>
        </section>
    );
};

export default SalaryComponents;
