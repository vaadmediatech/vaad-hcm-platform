import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import prisma from "../../config/prisma.ts";
import { activeEmployeeWhere, carryoverFrom, leaveToday, leaveYearOf } from "./leave.year.ts";

/**
 * Who a leave type is for, and keeping balances in step with that.
 *
 * Each leave type may limit itself by gender, employment type and months of service
 * (all optional; an empty rule means everyone). Only eligible people get a balance
 * and can request the leave. `syncLeaveBalances` is the one place balances are
 * created or removed for this, and it runs whenever a rule, a person's details, or
 * the date (service months) could change the answer.
 */

type Db = Prisma.TransactionClient | typeof prisma;

export type EligibilityPolicy = {
    eligible_genders: string[] | null;
    eligible_employment_types: string[] | null;
    min_service_months: number;
};

export type EligibilityPerson = {
    gender: string | null;
    employment_type: string;
    hire_date: Date | null;
};

const GENDER_LABEL: Record<string, string> = { female: "women", male: "men" };

const TYPE_LABEL: Record<string, string> = {
    "full-time": "full-time",
    "part-time": "part-time",
    contract: "contract",
    intern: "intern",
};

/** The date someone completes `months` of service (UTC midnight, like @db.Date values). */
export const serviceDateFrom = (hireDate: Date, months: number) =>
    DateTime.fromJSDate(hireDate, { zone: "utc" }).plus({ months }).toJSDate();

/**
 * Why `person` can't take this leave on `onDate`, or null if they can.
 * The message is shown to the employee as is.
 */
export const eligibilityProblem = (
    person: EligibilityPerson,
    policy: EligibilityPolicy,
    onDate: Date = leaveToday()
): string | null => {
    const genders = policy.eligible_genders ?? [];
    if (genders.length > 0 && !genders.includes(person.gender ?? "")) {
        const who = genders.map((g) => GENDER_LABEL[g] ?? g).join(" and ");
        return person.gender
            ? `This leave is only for ${who}.`
            : `This leave is only for ${who}, and your profile has no gender recorded. Ask HR to update it.`;
    }

    const types = policy.eligible_employment_types ?? [];
    if (types.length > 0 && !types.includes(person.employment_type)) {
        const which = types.map((t) => TYPE_LABEL[t] ?? t).join(", ");
        return `This leave is only for ${which} staff.`;
    }

    if (policy.min_service_months > 0) {
        if (!person.hire_date) {
            return "Your profile has no hire date, so your length of service can't be checked. Ask HR to update it.";
        }
        const from = serviceDateFrom(person.hire_date, policy.min_service_months);
        if (onDate < from) {
            const when = from.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
            return `You qualify for this leave after ${policy.min_service_months} months of service, from ${when}.`;
        }
    }

    return null;
};

export const isEligible = (person: EligibilityPerson, policy: EligibilityPolicy, onDate?: Date) =>
    eligibilityProblem(person, policy, onDate) === null;

export const leaveTypePolicySelect = {
    id: true,
    default_days_per_year: true,
    carries_over: true,
    max_carryover_days: true,
    eligible_genders: true,
    eligible_employment_types: true,
    min_service_months: true,
} satisfies Prisma.LeaveTypeSelect;

export const eligibilityPersonSelect = {
    id: true,
    gender: true,
    employment_type: true,
    hire_date: true,
} satisfies Prisma.EmployeeSelect;

/**
 * Makes `year`'s balances match the eligibility rules, for current employees:
 * - eligible and no balance → creates one (yearly allowance plus carry-over);
 * - not eligible and an untouched balance (nothing used or booked) → removes it.
 *
 * Balances with days used or booked are kept, so history is never lost. Existing
 * balances are otherwise left alone. Safe to run any number of times.
 *
 * Limit it with `employeeIds` / `leaveTypeIds`; leave both out to check everyone.
 */
export const syncLeaveBalances = async (
    db: Db,
    options: { year?: number; employeeIds?: string[]; leaveTypeIds?: string[] } = {}
) => {
    const today = leaveToday();
    const year = options.year ?? leaveYearOf(today);
    // For a future year, judge service length on 1 January of that year.
    const asOf = year > leaveYearOf(today) ? new Date(Date.UTC(year, 0, 1)) : today;

    const [leaveTypes, employees] = await Promise.all([
        db.leaveType.findMany({
            where: options.leaveTypeIds ? { id: { in: options.leaveTypeIds } } : undefined,
            select: leaveTypePolicySelect,
        }),
        db.employee.findMany({
            where: { ...activeEmployeeWhere, ...(options.employeeIds ? { id: { in: options.employeeIds } } : {}) },
            select: eligibilityPersonSelect,
        }),
    ]);
    if (!leaveTypes.length || !employees.length) return { created: 0, removed: 0 };

    const scope = {
        employee_id: { in: employees.map((e) => e.id) },
        leave_type_id: { in: leaveTypes.map((t) => t.id) },
    };
    const [current, previous] = await Promise.all([
        db.leaveBalance.findMany({ where: { year, ...scope } }),
        db.leaveBalance.findMany({ where: { year: year - 1, ...scope } }),
    ]);

    const key = (employeeId: string, typeId: string) => `${employeeId}:${typeId}`;
    const has = new Map(current.map((b) => [key(b.employee_id, b.leave_type_id), b]));
    const last = new Map(previous.map((b) => [key(b.employee_id, b.leave_type_id), b]));

    const toCreate: Prisma.LeaveBalanceCreateManyInput[] = [];
    const toRemove: string[] = [];

    for (const employee of employees) {
        for (const type of leaveTypes) {
            const k = key(employee.id, type.id);
            const balance = has.get(k);
            const eligible = isEligible(employee, type, asOf);

            if (eligible && !balance) {
                toCreate.push({
                    employee_id: employee.id,
                    leave_type_id: type.id,
                    year,
                    entitled_days: (type.default_days_per_year ?? 0) + carryoverFrom(type, last.get(k)),
                    used_days: 0,
                    pending_days: 0,
                });
            } else if (!eligible && balance && Number(balance.used_days ?? 0) === 0 && Number(balance.pending_days ?? 0) === 0) {
                toRemove.push(balance.id);
            }
        }
    }

    if (toCreate.length) await db.leaveBalance.createMany({ data: toCreate, skipDuplicates: true });
    if (toRemove.length) {
        // Re-check "untouched" in the delete itself, in case a request reserved days meanwhile.
        await db.leaveBalance.deleteMany({
            where: { id: { in: toRemove }, used_days: 0, pending_days: 0 },
        });
    }

    return { created: toCreate.length, removed: toRemove.length };
};

/** Eligibility syncing is a side effect: log a failure instead of failing the request. */
export const syncLeaveBalancesSafely = async (options: Parameters<typeof syncLeaveBalances>[1]) => {
    try {
        return await syncLeaveBalances(prisma, options);
    } catch (error) {
        console.error("Leave balance sync failed:", error);
        return null;
    }
};
