import type { ComponentProps, ReactNode } from "react";
import { AlertTriangle, Check, Gift, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PersonAvatar from "@/components/common/PersonAvatar";
import { cn } from "@/lib/utils";
import { FREQUENCY, money } from "../../utils/salaryUi";

/* Two labelled steps with a connecting line; done steps get a tick. */
export const FormSteps = ({ step, labels }: { step: 1 | 2; labels: [string, string] }) => (
    <ol className="flex items-center gap-3" aria-label={`Step ${step} of 2`}>
        {labels.map((label, i) => {
            const n = (i + 1) as 1 | 2;
            const done = n < step;
            const active = n === step;
            return (
                <li key={label} className={cn("flex items-center gap-2", i === 0 && "flex-1")}>
                    <span
                        className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition",
                            done ? "bg-emerald-500 text-white" : active ? "bg-[#1078A9] text-white" : "bg-slate-100 text-slate-500"
                        )}
                        aria-current={active ? "step" : undefined}
                    >
                        {done ? <Check className="size-3.5" /> : n}
                    </span>
                    <span className={cn("text-sm whitespace-nowrap", active ? "font-semibold text-slate-900" : "text-slate-500")}>{label}</span>
                    {i === 0 && <span className={cn("mx-1 h-px flex-1 rounded-full", done ? "bg-emerald-300" : "bg-slate-200")} />}
                </li>
            );
        })}
    </ol>
);

type Person = { firstName: string; lastName: string; employeeName: string; avatarUrl: string | null; jobTitle?: string | null; employeeCode: string | null };

export const PersonCard = ({ person, aside }: { person: Person; aside?: ReactNode }) => (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3">
        <PersonAvatar firstName={person.firstName} lastName={person.lastName} avatarUrl={person.avatarUrl} size="md" />
        <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{person.employeeName}</p>
            <p className="truncate text-xs text-slate-500">{[person.jobTitle, person.employeeCode].filter(Boolean).join(" · ") || "No job title"}</p>
        </div>
        {aside}
    </div>
);

export const Field = ({ label, htmlFor, error, hint, children, className }: { label: string; htmlFor?: string; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) => (
    <div className={cn("space-y-1.5", className)}>
        <Label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-700">
            {label}
        </Label>
        {children}
        {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
);

/** Number input with a ₦ prefix. */
export const MoneyInput = ({ className, ...props }: ComponentProps<"input">) => (
    <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-slate-400">₦</span>
        <Input type="number" inputMode="decimal" min="0" step="0.01" className={cn("h-10 pl-7 tabular-nums", className)} {...props} />
    </div>
);

/** Live estimate of what the person takes home, using the same split as the server. */
export const PayPreview = ({ annual, paye, before }: { annual: number; paye: number; before?: number }) => {
    const gross = annual > 0 ? annual / 12 : 0;
    const net = gross - paye;
    const tooMuchPaye = gross > 0 && paye > gross;
    const change = before && before > 0 && annual > 0 ? ((annual - before) / before) * 100 : null;

    return (
        <div className="rounded-xl border border-[#1078A9]/15 bg-[#1078A9]/[0.04] p-4">
            <div className="flex items-center justify-between">
                <p className="text-xs font-medium tracking-wide text-[#0d668f] uppercase">Monthly estimate</p>
                {change != null && Math.abs(change) >= 0.05 && (
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums", change > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                        {change > 0 ? "+" : ""}
                        {change.toFixed(1)}% vs current
                    </span>
                )}
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-3">
                <div>
                    <dt className="text-[11px] text-slate-500">Gross</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">{money(gross)}</dd>
                </div>
                <div>
                    <dt className="text-[11px] text-slate-500">PAYE</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-slate-600 tabular-nums">{paye > 0 ? `− ${money(paye)}` : money(0)}</dd>
                </div>
                <div>
                    <dt className="text-[11px] text-slate-500">Take-home</dt>
                    <dd className={cn("mt-0.5 text-sm font-semibold tabular-nums", tooMuchPaye ? "text-rose-600" : "text-[#0d668f]")}>{money(Math.max(0, net))}</dd>
                </div>
            </dl>
            {tooMuchPaye ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-600">
                    <AlertTriangle className="size-3.5" /> PAYE can't be more than the monthly gross.
                </p>
            ) : (
                annual > 0 && (
                    <p className="mt-3 text-[11px] text-slate-500">
                        Basic {money(annual * 0.22)} a year (22%). Housing 20%, transport 20%, medical 18%, meal 10% and wardrobe 10% make up the rest.
                    </p>
                )
            )}
        </div>
    );
};

export type EarningRow = {
    name: string;
    calculationType: "FIXED" | "PERCENTAGE";
    amount?: number;
    percentage?: number;
    calculationBaseType?: string;
    frequency: keyof typeof FREQUENCY;
};

const BASE_LABEL: Record<string, string> = {
    GROSS_SALARY: "gross salary",
    BASIC_SALARY: "basic salary",
    HOUSING_ALLOWANCE: "housing allowance",
    TRANSPORT_ALLOWANCE: "transport allowance",
    MEDICAL_ALLOWANCE: "medical allowance",
    MEAL_ALLOWANCE: "meal allowance",
    WARDROBE_ALLOWANCE: "wardrobe allowance",
    CUSTOM_AMOUNT: "a custom amount",
};

/** Step 2: the custom earnings, with the automatic ones noted underneath. */
export const EarningsStep = ({ rows, onAdd, onEdit, onRemove }: { rows: { key: string; earning: EarningRow | undefined }[]; onAdd: () => void; onEdit: (index: number) => void; onRemove: (index: number) => void }) => (
    <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
            <div>
                <h3 className="text-sm font-semibold text-slate-900">Extra earnings</h3>
                <p className="text-xs text-slate-500">Bonuses or allowances on top of the base salary. Optional.</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={onAdd} className="shrink-0">
                <Plus className="size-3.5" /> Add earning
            </Button>
        </div>

        {rows.length === 0 ? (
            <button
                type="button"
                onClick={onAdd}
                className="flex w-full cursor-pointer flex-col items-center rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center transition hover:border-[#1078A9]/40 hover:bg-[#1078A9]/[0.03]"
            >
                <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <Gift className="size-4" />
                </span>
                <span className="mt-3 text-sm font-medium text-slate-700">No extra earnings</span>
                <span className="mt-0.5 text-xs text-slate-500">Skip this step, or add a bonus or allowance.</span>
            </button>
        ) : (
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                {rows.map(({ key, earning }, index) => {
                    if (!earning) return null;
                    const pct = earning.calculationType === "PERCENTAGE";
                    return (
                        <li key={key} className="flex items-center gap-3 px-4 py-3">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">{earning.name}</p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {pct ? `${Number(earning.percentage ?? 0)}% of ${BASE_LABEL[earning.calculationBaseType ?? ""] ?? "base"}` : money(Number(earning.amount ?? 0))} · {FREQUENCY[earning.frequency].label}
                                </p>
                            </div>
                            <Button type="button" size="icon" variant="ghost" className="size-8 text-slate-500 hover:text-[#1078A9]" onClick={() => onEdit(index)} aria-label={`Edit ${earning.name}`}>
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" className="size-8 text-slate-400 hover:text-rose-600" onClick={() => onRemove(index)} aria-label={`Remove ${earning.name}`}>
                                <Trash2 className="size-3.5" />
                            </Button>
                        </li>
                    );
                })}
            </ul>
        )}

        <p className="flex items-start gap-2 rounded-lg bg-violet-50/70 px-3 py-2.5 text-xs text-violet-800">
            <Sparkles className="mt-0.5 size-3.5 shrink-0" />
            Leave Allowance (10% of basic) and 13th Month (15% of basic) are added automatically.
        </p>
    </div>
);
