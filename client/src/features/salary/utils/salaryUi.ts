import type { AdditionalEarning } from "../types/salary.types";

export const BRAND = "#1078A9";

export const money = (amount: number | string, decimals = 0) =>
    new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(Number(amount) || 0);

/** Salary dates are calendar days stored as UTC midnight: read the day, not the instant. */
export const dayKey = (iso: string) => iso.slice(0, 10);

export const formatDay = (iso: string) =>
    new Date(`${dayKey(iso)}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

const todayKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export type SalaryState = "ACTIVE" | "SCHEDULED" | "ENDED";

export const salaryState = (salary: { effectiveDate: string; endDate?: string | null }): SalaryState => {
    const today = todayKey();
    if (dayKey(salary.effectiveDate) > today) return "SCHEDULED";
    if (salary.endDate && dayKey(salary.endDate) < today) return "ENDED";
    return "ACTIVE";
};

export const FREQUENCY: Record<AdditionalEarning["frequency"], { label: string; per: string }> = {
    MONTHLY: { label: "Monthly", per: "/ month" },
    ANNUAL: { label: "Yearly", per: "/ year" },
    ONE_TIME: { label: "One-time", per: "once" },
};

/** System earnings the salary engine adds to every salary. */
export const SYSTEM_EARNINGS = new Set(["Leave Allowance", "13th Month"]);

export const initials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
