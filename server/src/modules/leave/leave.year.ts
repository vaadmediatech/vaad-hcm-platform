import { Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import prisma from "../../config/prisma.ts";
import { BLOCKED_STATUSES } from "../auth/auth.sessions.ts";

/**
 * Leave dates, leave years and day consumption.
 *
 * Dates: leave_requests.start_date / end_date are calendar dates (@db.Date). Prisma
 * returns them as UTC midnight, so every calculation here works in UTC on whole days,
 * and "today" means today's date in Lagos expressed the same way.
 */

export const LEAVE_ZONE = "Africa/Lagos";
const DAY_MS = 86_400_000;

type Db = Prisma.TransactionClient | typeof prisma;

/** Today's calendar date in Lagos, as UTC midnight (the same shape as a @db.Date value). */
export const leaveToday = () =>
    new Date(`${DateTime.now().setZone(LEAVE_ZONE).toISODate()}T00:00:00.000Z`);

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

export const isWeekend = (date: Date) => {
    const day = date.getUTCDay();
    return day === 0 || day === 6;
};

/** Monday–Friday days from start to end, both included. */
export const countWorkingDays = (start: Date, end: Date) => {
    let count = 0;
    for (let day = start; day <= end; day = addDays(day, 1)) {
        if (!isWeekend(day)) count++;
    }
    return count;
};

/** The leave year a request is charged to: the year it starts in. */
export const leaveYearOf = (date: Date) => date.getUTCFullYear();

/** Employees who are still with the company get leave balances. */
export const activeEmployeeWhere: Prisma.EmployeeWhereInput = {
    status: { notIn: BLOCKED_STATUSES },
};

type LeaveTypePolicy = {
    id: string;
    default_days_per_year: number | null;
    carries_over: boolean | null;
    max_carryover_days: number | null;
};

/** Unused days from last year that move into `year`, capped by the leave type's policy. */
export const carryoverFrom = (
    policy: LeaveTypePolicy,
    previous: { entitled_days: Prisma.Decimal; used_days: Prisma.Decimal | null; pending_days: Prisma.Decimal | null } | null | undefined
) => {
    if (!policy.carries_over || !previous) return 0;
    const unused =
        Number(previous.entitled_days) - Number(previous.used_days ?? 0) - Number(previous.pending_days ?? 0);
    return Math.min(Math.max(unused, 0), policy.max_carryover_days ?? 0);
};

/**
 * Returns the employee's balance for a leave type and year, creating it if it doesn't
 * exist yet (yearly allowance plus any carry-over). Lets people book next year's leave
 * before the new-year job has run, and covers a missed job run.
 */
export const ensureLeaveBalance = async (db: Db, employeeId: string, leaveTypeId: string, year: number) => {
    const key = { employee_id: employeeId, leave_type_id: leaveTypeId, year };
    const existing = await db.leaveBalance.findUnique({ where: { employee_id_leave_type_id_year: key } });
    if (existing) return existing;

    const policy = await db.leaveType.findUnique({
        where: { id: leaveTypeId },
        select: { id: true, default_days_per_year: true, carries_over: true, max_carryover_days: true },
    });
    if (!policy) return null;

    const previous = await db.leaveBalance.findUnique({
        where: { employee_id_leave_type_id_year: { ...key, year: year - 1 } },
    });

    return db.leaveBalance.upsert({
        where: { employee_id_leave_type_id_year: key },
        update: {},
        create: {
            ...key,
            entitled_days: (policy.default_days_per_year ?? 0) + carryoverFrom(policy, previous),
            used_days: 0,
            pending_days: 0,
        },
    });
};

/**
 * Moves an approved request's elapsed working days from "pending" to "used", one
 * LeaveDay row per date. Idempotent: a date already consumed is never counted again,
 * and it never consumes more days than the request has.
 */
export const catchUpLeaveDays = async (leaveRequestId: string) =>
    prisma.$transaction(async (tx) => {
        const request = await tx.leaveRequest.findUnique({
            where: { id: leaveRequestId },
            include: { leaveType: { select: { requires_balance: true } }, leaveDays: { where: { consumed: true }, select: { date: true } } },
        });
        if (!request || request.status !== "approved" || !request.leaveType.requires_balance) return 0;

        const today = leaveToday();
        const until = request.end_date < today ? request.end_date : today;
        if (until < request.start_date) return 0;

        const done = new Set(request.leaveDays.map((d) => d.date.getTime()));
        let left = Number(request.total_days) - done.size;
        const year = leaveYearOf(request.start_date);
        let consumed = 0;

        for (let day = request.start_date; day <= until && left > 0; day = addDays(day, 1)) {
            if (isWeekend(day) || done.has(day.getTime())) continue;

            await tx.leaveDay.upsert({
                where: { leave_request_id_date: { leave_request_id: request.id, date: day } },
                update: { consumed: true, consumed_at: new Date() },
                create: { leave_request_id: request.id, date: day, consumed: true, consumed_at: new Date() },
            });
            left--;
            consumed++;
        }

        if (consumed > 0) {
            await tx.leaveBalance.updateMany({
                where: { employee_id: request.employee_id, leave_type_id: request.leave_type_id, year },
                data: { pending_days: { decrement: consumed }, used_days: { increment: consumed } },
            });
        }
        return consumed;
    });

/**
 * Brings every approved leave that has started up to date. Run daily by
 * leaveDays.job.ts; safe to run any number of times.
 */
export const processApprovedLeaveDays = async () => {
    const today = leaveToday();
    const requests = await prisma.leaveRequest.findMany({
        where: {
            status: "approved",
            start_date: { lte: today },
            // Leave that ended over a year ago has been settled already.
            end_date: { gte: addDays(today, -400) },
            leaveType: { requires_balance: true },
        },
        select: { id: true },
    });

    let days = 0;
    for (const { id } of requests) days += await catchUpLeaveDays(id);
    return { requests: requests.length, days };
};
