import { Gift, Sparkles } from "lucide-react";
import type { AdditionalEarning } from "@/features/salary/types/salary.types";
import { FREQUENCY, SYSTEM_EARNINGS, money } from "../utils/salaryUi";

interface AdditionalEarningsProps {
    earnings: AdditionalEarning[];
}

const describe = (earning: AdditionalEarning) =>
    earning.calculationType === "PERCENTAGE" && earning.percentage != null
        ? `${Number(earning.percentage)}% of ${earning.calculationBase != null ? money(earning.calculationBase) : "base"}`
        : "Fixed amount";

/** Earnings on top of the base: the automatic ones first, then anything HR added. */
const AdditionalEarnings = ({ earnings }: AdditionalEarningsProps) => {
    const sorted = [...earnings].sort((a, b) => Number(SYSTEM_EARNINGS.has(b.name)) - Number(SYSTEM_EARNINGS.has(a.name)));

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <header className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#1078A9]/10 text-[#1078A9]">
                    <Gift className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900">Additional earnings</h3>
                    <p className="text-xs text-slate-500">Bonuses and allowances outside the base salary</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">{earnings.length}</span>
            </header>

            {sorted.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-slate-500">No additional earnings.</p>
            ) : (
                <ul className="divide-y divide-slate-100">
                    {sorted.map((earning) => {
                        const automatic = SYSTEM_EARNINGS.has(earning.name);
                        const frequency = FREQUENCY[earning.frequency];
                        return (
                            <li key={earning.id} className="flex items-center gap-4 px-6 py-3.5">
                                <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
                                        {earning.name}
                                        {automatic && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">
                                                <Sparkles className="size-3" /> Automatic
                                            </span>
                                        )}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {describe(earning)} · {frequency.label}
                                    </p>
                                </div>
                                <p className="shrink-0 text-right">
                                    <span className="block text-sm font-semibold text-slate-900 tabular-nums">{money(earning.amount)}</span>
                                    <span className="text-[11px] text-slate-400">{frequency.per}</span>
                                </p>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
};

export default AdditionalEarnings;
