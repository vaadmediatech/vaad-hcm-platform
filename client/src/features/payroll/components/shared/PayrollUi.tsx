import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { PayrollStatus } from "../../types/payroll.types";
import { STATUS_META, STATUS_ORDER, STEPS } from "../../utils/payrollFormat";

/* Small building blocks shared by the payroll screens. */

export const Panel = ({
    title,
    description,
    icon,
    action,
    children,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) => (
    <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs", className)}>
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex min-w-0 items-start gap-3">
                {icon && (
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-600 ring-1 ring-slate-200 [&_svg]:size-4">
                        {icon}
                    </span>
                )}
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                    {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
                </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </header>
        <div className="min-h-0 flex-1">{children}</div>
    </section>
);

export const PanelEmpty = ({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) => (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
        {icon && (
            <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-400 ring-1 ring-slate-200 [&_svg]:size-5">
                {icon}
            </span>
        )}
        <p className="text-sm font-medium text-slate-800">{title}</p>
        {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
        {action && <div className="mt-4">{action}</div>}
    </div>
);

export const PayrollStatusBadge = ({ status, className }: { status: PayrollStatus; className?: string }) => {
    const meta = STATUS_META[status];
    return (
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", meta.className, className)}>
            <span className={cn("size-1.5 rounded-full", meta.dot)} />
            {meta.label}
        </span>
    );
};

const TONES = {
    sky: "bg-sky-50 text-sky-600 ring-sky-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    rose: "bg-rose-50 text-rose-600 ring-rose-100",
};

export const KpiCard = ({
    label,
    value,
    hint,
    icon,
    tone,
    loading,
    title,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    icon: ReactNode;
    tone: keyof typeof TONES;
    loading?: boolean;
    /** Full value on hover, when `value` is abbreviated. */
    title?: string;
}) => (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-slate-600">{label}</p>
            <span className={cn("flex size-9 items-center justify-center rounded-xl ring-1 [&_svg]:size-4.5", TONES[tone])}>{icon}</span>
        </div>
        {loading ? (
            <Skeleton className="mt-3 h-9 w-28" />
        ) : (
            <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl" title={title}>
                {value}
            </p>
        )}
        {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
);

/** Calculate → Review → Approve → Pay, with who did each step. */
export const PayrollStepper = ({
    status,
    people,
    compact,
}: {
    status: PayrollStatus;
    /** "Name · date" under each completed step. */
    people?: Partial<Record<PayrollStatus, string | null>>;
    compact?: boolean;
}) => {
    const reached = STATUS_ORDER[status];
    return (
        <ol className={cn("grid grid-cols-4", compact ? "gap-1" : "gap-2")}>
            {STEPS.map((step, index) => {
                const order = STATUS_ORDER[step.status];
                const done = reached >= order;
                const current = reached + 1 === order;
                return (
                    <li key={step.status} className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span
                                className={cn(
                                    "flex shrink-0 items-center justify-center rounded-full font-semibold",
                                    compact ? "size-5 text-[10px]" : "size-7 text-xs",
                                    done
                                        ? "bg-emerald-500 text-white"
                                        : current
                                          ? "bg-[#1078A9] text-white ring-4 ring-[#1078A9]/15"
                                          : "bg-slate-100 text-slate-400"
                                )}
                            >
                                {done ? <Check className={compact ? "size-3" : "size-3.5"} /> : index + 1}
                            </span>
                            <span className={cn("h-0.5 flex-1 rounded-full", index === STEPS.length - 1 ? "invisible" : done ? "bg-emerald-300" : "bg-slate-200")} />
                        </div>
                        {!compact && (
                            <div className="mt-2 pr-2">
                                <p className={cn("text-xs font-semibold", done ? "text-slate-900" : current ? "text-[#0d668f]" : "text-slate-400")}>
                                    {done ? step.done : step.label}
                                </p>
                                {done && people?.[step.status] && <p className="mt-0.5 truncate text-[11px] text-slate-500">{people[step.status]}</p>}
                            </div>
                        )}
                    </li>
                );
            })}
        </ol>
    );
};

export const ErrorRow = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
        {message}
        {onRetry && (
            <button type="button" onClick={onRetry} className="shrink-0 cursor-pointer font-medium underline">
                Try again
            </button>
        )}
    </div>
);
