import type { Money, PayrollStatus, SkippedEmployee } from "../types/payroll.types";

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nairaWhole = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const nairaCompact = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    notation: "compact",
    maximumFractionDigits: 2,
});

/** ₦1,234,567.89 */
export const formatMoney = (value: Money | number | null | undefined) => naira.format(Number(value ?? 0));
/** ₦1,234,568 */
export const formatMoneyWhole = (value: Money | number | null | undefined) => nairaWhole.format(Number(value ?? 0));
/** ₦9.64M */
export const formatMoneyCompact = (value: Money | number | null | undefined) => nairaCompact.format(Number(value ?? 0));

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const MONTH_NAMES = MONTHS;
/** December 2026 */
export const periodLabel = (year: number, month: number) => `${MONTHS[month - 1]} ${year}`;
/** Dec */
export const shortMonth = (month: number) => MONTHS[month - 1].slice(0, 3);

const dateTime = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const dateOnly = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

export const formatDateTime = (value: string | null | undefined) => (value ? dateTime.format(new Date(value)) : "—");
export const formatDate = (value: string | null | undefined) => (value ? dateOnly.format(new Date(value)) : "—");

/** Percent change from `before` to `after`, or null when there's nothing to compare. */
export const percentChange = (after: Money | number, before: Money | number | null | undefined) => {
    const b = Number(before ?? 0);
    if (!b) return null;
    return ((Number(after) - b) / b) * 100;
};

/** The sign-off steps a run goes through, in order. */
export const STEPS: { status: PayrollStatus; label: string; done: string }[] = [
    { status: "CALCULATED", label: "Calculate", done: "Calculated" },
    { status: "REVIEWED", label: "Review", done: "Reviewed" },
    { status: "APPROVED", label: "Approve", done: "Approved" },
    { status: "PROCESSED", label: "Pay", done: "Paid" },
];

export const STATUS_ORDER: Record<PayrollStatus, number> = {
    DRAFT: 0,
    CALCULATED: 1,
    REVIEWED: 2,
    APPROVED: 3,
    PROCESSED: 4,
    CANCELLED: -1,
};

export const STATUS_META: Record<PayrollStatus, { label: string; next: string; className: string; dot: string }> = {
    DRAFT: { label: "Draft", next: "Needs calculating", className: "bg-slate-100 text-slate-700 ring-slate-200", dot: "bg-slate-400" },
    CALCULATED: { label: "Calculated", next: "Needs review", className: "bg-sky-50 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
    REVIEWED: { label: "Reviewed", next: "Needs approval", className: "bg-violet-50 text-violet-800 ring-violet-200", dot: "bg-violet-500" },
    APPROVED: { label: "Approved", next: "Ready to pay", className: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
    PROCESSED: { label: "Paid", next: "Done", className: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
    CANCELLED: { label: "Cancelled", next: "—", className: "bg-slate-100 text-slate-500 ring-slate-200", dot: "bg-slate-300" },
};

export const SKIP_REASON: Record<SkippedEmployee["reason"], string> = {
    SALARY_NOT_CONFIGURED: "No salary set up yet",
    NO_SALARY_FOR_PAYROLL_PERIOD: "Their salary doesn't cover this month",
};

export const FREQUENCY_LABEL = { MONTHLY: "Monthly", ANNUAL: "Annual", ONE_TIME: "One-time" } as const;

export const initialsOf = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
