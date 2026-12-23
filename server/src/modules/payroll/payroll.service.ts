import { Prisma, type MonthlyPayrollStatus } from "@prisma/client";
import { DateTime } from "luxon";
import prisma from "../../config/prisma.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import type {
    EmployeePayrollSnapshot,
    GetPayrollByIdParams,
    GetPayrollsInput,
    PayrollActor,
    PreparePayrollInput,
    SalaryPeriod,
    SkippedEmployee,
} from "./payroll.types.ts";

/* ---------------------------------------------------------------------------
 * Payroll runs, one per calendar month:
 *   DRAFT → CALCULATED → REVIEWED → APPROVED → PROCESSED (paid)
 * - Calculating snapshots everyone's pay; recalculating replaces the snapshot.
 * - A reviewed or approved run can be reopened (back to CALCULATED) to fix it.
 * - Status changes are atomic (`updateMany` on the expected status), so two people
 *   can't push the same step twice.
 * - HR can't approve a run they reviewed; admins can.
 * ------------------------------------------------------------------------- */

export const PAYROLL_ZONE = "Africa/Lagos";
const DAY_MS = 86_400_000;
const THIRTEENTH_MONTH_RATE = 15;

/** Statuses that are still paid; leavers are paid up to their exit date. */
const PAYABLE_STATUSES = ["active", "inactive", "unconfirmed"];
const EXIT_STATUSES = ["resigned", "terminated", "dismissed"];

const IN_PROGRESS: MonthlyPayrollStatus[] = ["DRAFT", "CALCULATED", "REVIEWED", "APPROVED"];

/* ------------------------------- Date helpers ------------------------------ */

/** The calendar day of a date, as UTC midnight (all stored dates are UTC days). */
const dayOf = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
const daysInclusive = (start: Date, end: Date) => Math.round((dayOf(end).getTime() - dayOf(start).getTime()) / DAY_MS) + 1;
const later = (a: Date, b: Date) => (a > b ? a : b);
const earlier = (a: Date, b: Date) => (a < b ? a : b);
const monthDays = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** This month in Lagos. */
export const currentPeriod = () => {
    const now = DateTime.now().setZone(PAYROLL_ZONE);
    return { year: now.year, month: now.month };
};

const periodIndex = (p: { year: number; month: number }) => p.year * 12 + (p.month - 1);
const periodFromIndex = (index: number) => ({ year: Math.floor(index / 12), month: (index % 12) + 1 });

export const periodLabel = (year: number, month: number) =>
    DateTime.fromObject({ year, month, day: 1 }, { zone: "utc" }).toFormat("LLLL yyyy");

const prorate = (amount: Prisma.Decimal, days: number, totalDays: number) =>
    amount.mul(days).div(totalDays).toDecimalPlaces(2);

const zero = () => new Prisma.Decimal(0);

const fullName = (p: { first_name: string; last_name: string }) => `${p.first_name} ${p.last_name}`;

/* --------------------------------- Prepare -------------------------------- */

export const preparePayroll = async (input: PreparePayrollInput, userId: string) => {
    const { month, year } = input;

    // Next month at the latest: there's nothing to pay further ahead.
    if (periodIndex({ year, month }) > periodIndex(currentPeriod()) + 1) {
        throw new AppError("You can prepare payroll up to next month only.", 400, "PAYROLL_PERIOD_TOO_FAR");
    }

    const periodStart = new Date(Date.UTC(year, month - 1, 1));
    const periodEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    try {
        return await prisma.monthlyPayroll.create({
            data: { month, year, periodStart, periodEnd, status: "DRAFT", preparedBy: userId, preparedAt: new Date() },
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw new AppError(`Payroll for ${periodLabel(year, month)} already exists.`, 409, "PAYROLL_ALREADY_EXISTS");
        }
        throw error;
    }
};

/* -------------------------------- Calculate ------------------------------- */

export const calculateMonthlyPayroll = async (payrollId: string) =>
    prisma.$transaction(
        async (tx) => {
            const payroll = await tx.monthlyPayroll.findUnique({ where: { id: payrollId } });
            if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
            if (payroll.status !== "DRAFT" && payroll.status !== "CALCULATED") {
                throw new AppError("Reopen this payroll before recalculating it.", 409, "PAYROLL_NOT_EDITABLE");
            }

            const periodStart = dayOf(payroll.periodStart);
            const periodEnd = dayOf(payroll.periodEnd);
            const totalDays = monthDays(payroll.year, payroll.month);

            const employees = await tx.employee.findMany({
                where: {
                    OR: [
                        { status: { in: PAYABLE_STATUSES } },
                        { status: { in: EXIT_STATUSES }, date_exited: { gte: payroll.periodStart, lte: payroll.periodEnd } },
                    ],
                },
                include: {
                    departments: { include: { department: { select: { name: true } } } },
                    salaries: {
                        where: {
                            effectiveDate: { lte: payroll.periodEnd },
                            OR: [{ endDate: null }, { endDate: { gte: payroll.periodStart } }],
                        },
                        include: { components: true, additionalEarnings: true },
                        orderBy: { effectiveDate: "asc" },
                    },
                    _count: { select: { salaries: true } },
                },
                orderBy: [{ first_name: "asc" }, { last_name: "asc" }],
            });

            // Release unpaid 13th Month records from an earlier calculation of this run.
            await tx.annualEarningPayment.updateMany({
                where: { payrollId, status: "PENDING" },
                data: { payrollId: null },
            });

            const snapshots: EmployeePayrollSnapshot[] = [];
            const skipped: SkippedEmployee[] = [];

            for (const employee of employees) {
                const employeeName = fullName(employee);
                const start = employee.hire_date ? later(dayOf(employee.hire_date), periodStart) : periodStart;
                const end = employee.date_exited ? earlier(dayOf(employee.date_exited), periodEnd) : periodEnd;

                // Not employed during this month (joins later or left earlier): not a payroll problem.
                if (start > end) continue;

                if (employee.salaries.length === 0) {
                    skipped.push({
                        employeeId: employee.id,
                        employeeName,
                        reason: employee._count.salaries === 0 ? "SALARY_NOT_CONFIGURED" : "NO_SALARY_FOR_PAYROLL_PERIOD",
                    });
                    continue;
                }

                // Split the month into the days each salary record covers.
                const periods: SalaryPeriod[] = [];
                employee.salaries.forEach((salary, index) => {
                    const next = employee.salaries[index + 1];
                    const segmentStart = later(start, dayOf(salary.effectiveDate));
                    let segmentEnd = salary.endDate ? earlier(end, dayOf(salary.endDate)) : end;
                    if (next) segmentEnd = earlier(segmentEnd, new Date(dayOf(next.effectiveDate).getTime() - DAY_MS));
                    if (segmentStart > segmentEnd) return;
                    periods.push({ salary, startDate: segmentStart, endDate: segmentEnd, days: daysInclusive(segmentStart, segmentEnd) });
                });

                if (periods.length === 0) {
                    skipped.push({ employeeId: employee.id, employeeName, reason: "NO_SALARY_FOR_PAYROLL_PERIOD" });
                    continue;
                }

                let monthlyGross = zero();
                let paye = zero();
                let annualBase = zero();
                let annualBasic = zero();
                let additional = zero();
                let hasBasic = false;
                const components = new Map<string, { percentage: Prisma.Decimal; annualAmount: Prisma.Decimal; monthlyAmount: Prisma.Decimal }>();
                const earnings: EmployeePayrollSnapshot["earnings"] = [];

                for (const { salary, days } of periods) {
                    monthlyGross = monthlyGross.plus(prorate(salary.monthlyGross, days, totalDays));
                    paye = paye.plus(prorate(salary.paye, days, totalDays));
                    annualBase = annualBase.plus(prorate(salary.annualBaseSalary, days, totalDays));

                    for (const component of salary.components) {
                        const annualShare = prorate(component.annualAmount, days, totalDays);
                        const monthlyShare = prorate(component.annualAmount.div(12), days, totalDays);
                        if (component.name.trim().toLowerCase().includes("basic")) {
                            hasBasic = true;
                            annualBasic = annualBasic.plus(annualShare);
                        }
                        const existing = components.get(component.name);
                        if (existing) {
                            existing.annualAmount = existing.annualAmount.plus(annualShare);
                            existing.monthlyAmount = existing.monthlyAmount.plus(monthlyShare);
                        } else {
                            components.set(component.name, { percentage: component.percentage, annualAmount: annualShare, monthlyAmount: monthlyShare });
                        }
                    }

                    for (const earning of salary.additionalEarnings) {
                        // Monthly earnings follow the days worked. A one-time earning is paid in full in
                        // the month its salary record takes effect. Annual ones (13th Month, leave
                        // allowance) are not paid monthly.
                        let amount: Prisma.Decimal | null = null;
                        if (earning.frequency === "MONTHLY") {
                            amount = prorate(earning.amount, days, totalDays);
                        } else if (
                            earning.frequency === "ONE_TIME" &&
                            dayOf(salary.effectiveDate) >= periodStart &&
                            dayOf(salary.effectiveDate) <= periodEnd
                        ) {
                            amount = earning.amount.toDecimalPlaces(2);
                        }
                        if (!amount || amount.lessThanOrEqualTo(0)) continue;

                        additional = additional.plus(amount);
                        earnings.push({
                            name: earning.name,
                            amount,
                            calculationType: earning.calculationType,
                            percentage: earning.percentage,
                            calculationBase: earning.calculationBase,
                            calculationBaseType: earning.calculationBaseType ?? null,
                            frequency: earning.frequency,
                        });
                    }
                }

                // 13th Month: 15% of annual basic salary, paid with December's payroll, once a year.
                if (payroll.month === 12) {
                    if (!hasBasic) {
                        throw new AppError(
                            `${employeeName}'s salary has no Basic Salary component, so the 13th Month can't be worked out. Review their salary first.`,
                            400,
                            "BASIC_SALARY_COMPONENT_MISSING"
                        );
                    }
                    const existing = await tx.annualEarningPayment.findUnique({
                        where: { employeeId_type_year: { employeeId: employee.id, type: "THIRTEENTH_MONTH", year: payroll.year } },
                    });
                    if (existing?.status !== "PAID") {
                        const amount = annualBasic.mul(THIRTEENTH_MONTH_RATE).div(100).toDecimalPlaces(2);
                        if (amount.greaterThan(0)) {
                            if (existing) {
                                await tx.annualEarningPayment.update({ where: { id: existing.id }, data: { amount, payrollId } });
                            } else {
                                await tx.annualEarningPayment.create({
                                    data: { employeeId: employee.id, type: "THIRTEENTH_MONTH", year: payroll.year, amount, status: "PENDING", payrollId },
                                });
                            }
                            additional = additional.plus(amount);
                            earnings.push({
                                name: "13th Month",
                                amount,
                                calculationType: "PERCENTAGE",
                                percentage: new Prisma.Decimal(THIRTEENTH_MONTH_RATE),
                                calculationBase: annualBasic,
                                calculationBaseType: "BASIC_SALARY",
                                frequency: "ANNUAL",
                            });
                        }
                    }
                }

                const otherDeductions = zero();
                const grossPay = monthlyGross.plus(additional).toDecimalPlaces(2);
                const netPay = grossPay.minus(paye).minus(otherDeductions).toDecimalPlaces(2);
                if (netPay.lessThan(0)) {
                    throw new AppError(`PAYE is more than ${employeeName}'s gross pay. Review their salary.`, 400, "INVALID_NET_PAY");
                }

                snapshots.push({
                    employeeId: employee.id,
                    employeeName,
                    employeeNumber: employee.employee_code,
                    employeeEmail: employee.email,
                    jobTitle: employee.job_title,
                    departmentNames: [...new Set(employee.departments.map((d) => d.department.name))],
                    annualBaseSalary: annualBase.mul(totalDays).div(periods.reduce((n, p) => n + p.days, 0)).toDecimalPlaces(2),
                    monthlyGross: monthlyGross.toDecimalPlaces(2),
                    additionalEarnings: additional.toDecimalPlaces(2),
                    grossPay,
                    paye: paye.toDecimalPlaces(2),
                    otherDeductions,
                    netPay,
                    components: [...components.entries()].map(([name, v]) => ({
                        name,
                        percentage: v.percentage,
                        annualAmount: v.annualAmount.toDecimalPlaces(2),
                        monthlyAmount: v.monthlyAmount.toDecimalPlaces(2),
                    })),
                    earnings,
                });
            }

            if (snapshots.length === 0) {
                throw new AppError(
                    "Nobody can be paid for this month yet: no one has a salary that covers it.",
                    400,
                    "NO_ELIGIBLE_EMPLOYEES"
                );
            }

            // Replace the previous snapshot. Payslips only exist once a run is paid, but check anyway.
            const existing = await tx.monthlyPayrollEmployee.findMany({ where: { payrollId }, select: { id: true } });
            const existingIds = existing.map((e) => e.id);
            if (existingIds.length > 0) {
                if (await tx.payslip.count({ where: { payrollEmployeeId: { in: existingIds } } })) {
                    throw new AppError("This payroll already has payslips and can't be recalculated.", 409, "PAYSLIPS_ALREADY_GENERATED");
                }
                await tx.payrollEmployeeComponent.deleteMany({ where: { payrollEmployeeId: { in: existingIds } } });
                await tx.payrollEmployeeEarning.deleteMany({ where: { payrollEmployeeId: { in: existingIds } } });
                await tx.monthlyPayrollEmployee.deleteMany({ where: { payrollId } });
            }

            for (const s of snapshots) {
                const { components, earnings, ...row } = s;
                await tx.monthlyPayrollEmployee.create({
                    data: { payrollId, ...row, components: { create: components }, earnings: { create: earnings } },
                });
            }

            const totals = snapshots.reduce(
                (t, s) => ({
                    gross: t.gross.plus(s.grossPay),
                    earnings: t.earnings.plus(s.additionalEarnings),
                    paye: t.paye.plus(s.paye),
                    deductions: t.deductions.plus(s.otherDeductions),
                    net: t.net.plus(s.netPay),
                }),
                { gross: zero(), earnings: zero(), paye: zero(), deductions: zero(), net: zero() }
            );

            const updated = await tx.monthlyPayroll.update({
                where: { id: payrollId },
                data: {
                    status: "CALCULATED",
                    totalEmployees: snapshots.length,
                    totalGross: totals.gross,
                    totalEarnings: totals.earnings,
                    totalPaye: totals.paye,
                    totalDeductions: totals.deductions,
                    totalNetPay: totals.net,
                    skippedEmployees: skipped,
                    // A recalculation starts the sign-off again.
                    reviewedBy: null,
                    reviewedAt: null,
                    approvedBy: null,
                    approvedAt: null,
                },
            });

            return { payroll: updated, skippedEmployees: skipped };
        },
        { maxWait: 10_000, timeout: 60_000 }
    );

/* --------------------------------- Read ---------------------------------- */

const peopleNames = async (ids: (string | null)[]) => {
    const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    if (wanted.length === 0) return new Map<string, string>();
    const people = await prisma.employee.findMany({ where: { id: { in: wanted } }, select: { id: true, first_name: true, last_name: true } });
    return new Map(people.map((p) => [p.id, fullName(p)]));
};

export const getPayrollById = async (payrollId: string, params: GetPayrollByIdParams) => {
    const { search, department, page = 1, limit = 10 } = params;

    const payroll = await prisma.monthlyPayroll.findUnique({
        where: { id: payrollId },
        include: { annualEarningPayments: { orderBy: { createdAt: "asc" } } },
    });
    if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");

    const where: Prisma.MonthlyPayrollEmployeeWhereInput = {
        payrollId,
        ...(search && {
            OR: [
                { employeeName: { contains: search, mode: "insensitive" } },
                { employeeNumber: { contains: search, mode: "insensitive" } },
                { employeeEmail: { contains: search, mode: "insensitive" } },
            ],
        }),
        ...(department && { departmentNames: { has: department } }),
    };

    const [employees, filteredTotal, everyone, payslipCounts, names] = await Promise.all([
        prisma.monthlyPayrollEmployee.findMany({
            where,
            include: {
                components: { orderBy: { annualAmount: "desc" } },
                earnings: true,
                payslip: { select: { id: true, status: true, generatedAt: true, failureReason: true } },
                employee: { select: { avatar_url: true, employee_code: true, bank_name: true, account_number: true, status: true } },
            },
            orderBy: { employeeName: "asc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma.monthlyPayrollEmployee.count({ where }),
        prisma.monthlyPayrollEmployee.findMany({
            where: { payrollId },
            select: { departmentNames: true, employee: { select: { bank_name: true, account_number: true } } },
        }),
        prisma.payslip.groupBy({ by: ["status"], where: { payrollEmployee: { payrollId } }, _count: true }),
        peopleNames([payroll.preparedBy, payroll.reviewedBy, payroll.approvedBy, payroll.processedBy]),
    ]);

    const rows = await Promise.all(
        employees.map(async ({ employee, ...row }) => ({
            ...row,
            employee: employee
                ? {
                      avatar_url: await getAvatarUrl(employee.avatar_url),
                      employee_code: employee.employee_code,
                      status: employee.status,
                      has_bank_details: Boolean(employee.bank_name && employee.account_number),
                  }
                : null,
        }))
    );

    const countOf = (status: string) => payslipCounts.find((c) => c.status === status)?._count ?? 0;

    return {
        ...payroll,
        preparedByName: payroll.preparedBy ? names.get(payroll.preparedBy) ?? null : null,
        reviewedByName: payroll.reviewedBy ? names.get(payroll.reviewedBy) ?? null : null,
        approvedByName: payroll.approvedBy ? names.get(payroll.approvedBy) ?? null : null,
        processedByName: payroll.processedBy ? names.get(payroll.processedBy) ?? null : null,
        missingBankDetails: everyone.filter((e) => !e.employee.bank_name || !e.employee.account_number).length,
        payslips: { generated: countOf("GENERATED"), failed: countOf("FAILED"), pending: payroll.totalEmployees - countOf("GENERATED") - countOf("FAILED") },
        employees: rows,
        departments: [...new Set(everyone.flatMap((e) => e.departmentNames))].sort(),
        pagination: { page, limit, total: filteredTotal, totalPages: Math.max(1, Math.ceil(filteredTotal / limit)) },
    };
};

export const getPayrolls = async (query: GetPayrollsInput) => {
    const { page, limit, year, month, status, search } = query;
    const searchYear = search && /^\d{4}$/.test(search) ? Number(search) : undefined;

    const where: Prisma.MonthlyPayrollWhereInput = {
        ...(year && { year }),
        ...(month && { month }),
        ...(status && { status }),
        ...(searchYear && { year: searchYear }),
    };

    const [payrolls, total, years] = await Promise.all([
        prisma.monthlyPayroll.findMany({
            where,
            orderBy: [{ year: "desc" }, { month: "desc" }],
            skip: (page - 1) * limit,
            take: limit,
            select: {
                id: true,
                month: true,
                year: true,
                status: true,
                totalEmployees: true,
                totalGross: true,
                totalEarnings: true,
                totalPaye: true,
                totalDeductions: true,
                totalNetPay: true,
                preparedAt: true,
                reviewedAt: true,
                approvedAt: true,
                processedAt: true,
                createdAt: true,
                skippedEmployees: true,
            },
        }),
        prisma.monthlyPayroll.count({ where }),
        prisma.monthlyPayroll.findMany({ distinct: ["year"], select: { year: true }, orderBy: { year: "desc" } }),
    ]);

    return {
        years: years.map((y) => y.year),
        payrolls: payrolls.map(({ skippedEmployees, ...p }) => ({
            ...p,
            skippedCount: Array.isArray(skippedEmployees) ? skippedEmployees.length : 0,
        })),
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
};

/* ------------------------------- Sign-off -------------------------------- */

const isAdmin = (actor: PayrollActor) => actor.role === "admin";

/** Moves a run from one status to the next, or explains why it can't. */
const transition = async (
    payrollId: string,
    from: MonthlyPayrollStatus[],
    data: Prisma.MonthlyPayrollUpdateManyMutationInput,
    wrongStatusMessage: string
) => {
    const { count } = await prisma.monthlyPayroll.updateMany({ where: { id: payrollId, status: { in: from } }, data });
    const payroll = await prisma.monthlyPayroll.findUnique({ where: { id: payrollId } });
    if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
    if (count === 0) throw new AppError(wrongStatusMessage, 409, "PAYROLL_WRONG_STATUS");
    return payroll;
};

export const reviewPayroll = (payrollId: string, actor: PayrollActor) =>
    transition(
        payrollId,
        ["CALCULATED"],
        { status: "REVIEWED", reviewedBy: actor.id, reviewedAt: new Date() },
        "Only a calculated payroll can be marked as reviewed."
    );

export const approvePayroll = async (payrollId: string, actor: PayrollActor) => {
    const current = await prisma.monthlyPayroll.findUnique({ where: { id: payrollId }, select: { reviewedBy: true } });
    if (!current) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
    if (!isAdmin(actor) && current.reviewedBy === actor.id) {
        throw new AppError("You reviewed this payroll, so someone else must approve it.", 403, "SELF_APPROVAL_NOT_ALLOWED");
    }
    return transition(
        payrollId,
        ["REVIEWED"],
        { status: "APPROVED", approvedBy: actor.id, approvedAt: new Date() },
        "Only a reviewed payroll can be approved."
    );
};

/** Back to CALCULATED so it can be corrected and recalculated. */
export const reopenPayroll = (payrollId: string) =>
    transition(
        payrollId,
        ["REVIEWED", "APPROVED"],
        { status: "CALCULATED", reviewedBy: null, reviewedAt: null, approvedBy: null, approvedAt: null },
        "Only a reviewed or approved payroll can be reopened. A paid payroll can't be changed."
    );

/** Marks the run as paid and settles its 13th Month records. Payslips are generated afterwards. */
export const processPayroll = async (payrollId: string, actor: PayrollActor) =>
    prisma.$transaction(async (tx) => {
        const processedAt = new Date();
        const { count } = await tx.monthlyPayroll.updateMany({
            where: { id: payrollId, status: "APPROVED" },
            data: { status: "PROCESSED", processedBy: actor.id, processedAt },
        });
        const payroll = await tx.monthlyPayroll.findUnique({ where: { id: payrollId } });
        if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
        if (count === 0) {
            throw new AppError(
                payroll.status === "PROCESSED" ? "This payroll has already been paid." : "Only an approved payroll can be paid.",
                409,
                "PAYROLL_WRONG_STATUS"
            );
        }
        await tx.annualEarningPayment.updateMany({
            where: { payrollId, status: "PENDING" },
            data: { status: "PAID", paidAt: processedAt },
        });
        return payroll;
    });

export const deletePayroll = async (payrollId: string): Promise<void> => {
    await prisma.$transaction(async (tx) => {
        const [payroll] = await tx.$queryRaw<{ status: string }[]>`
            SELECT "status" FROM "MonthlyPayroll" WHERE "id" = ${payrollId}::uuid FOR UPDATE
        `;
        if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
        if (payroll.status !== "DRAFT" && payroll.status !== "CALCULATED") {
            throw new AppError("Only a draft or calculated payroll can be deleted. Reopen it first.", 409, "PAYROLL_NOT_DELETABLE");
        }

        const employeeIds = (await tx.monthlyPayrollEmployee.findMany({ where: { payrollId }, select: { id: true } })).map((e) => e.id);
        if (await tx.payslip.findFirst({ where: { payrollEmployeeId: { in: employeeIds } }, select: { id: true } })) {
            throw new AppError("This payroll has payslips and can't be deleted.", 409, "PAYSLIPS_ALREADY_GENERATED");
        }
        if (await tx.annualEarningPayment.findFirst({ where: { payrollId, status: "PAID" }, select: { id: true } })) {
            throw new AppError("This payroll has a paid 13th Month and can't be deleted.", 409, "PAYROLL_HAS_PAID_EARNINGS");
        }

        await tx.annualEarningPayment.updateMany({ where: { payrollId, status: "PENDING" }, data: { payrollId: null } });
        await tx.payrollEmployeeEarning.deleteMany({ where: { payrollEmployeeId: { in: employeeIds } } });
        await tx.payrollEmployeeComponent.deleteMany({ where: { payrollEmployeeId: { in: employeeIds } } });
        await tx.monthlyPayrollEmployee.deleteMany({ where: { payrollId } });
        await tx.monthlyPayroll.delete({ where: { id: payrollId } });
    });
};

/* ----------------------------- Bank schedule ------------------------------ */

const csvCell = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    // Quote everything, and stop spreadsheet formulas.
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
};

/** A CSV of who to pay and where, for the bank transfer. From approval onwards. */
export const getBankSchedule = async (payrollId: string) => {
    const payroll = await prisma.monthlyPayroll.findUnique({ where: { id: payrollId }, select: { month: true, year: true, status: true } });
    if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
    if (payroll.status !== "APPROVED" && payroll.status !== "PROCESSED") {
        throw new AppError("The bank schedule is available once the payroll is approved.", 409, "PAYROLL_NOT_APPROVED");
    }

    const rows = await prisma.monthlyPayrollEmployee.findMany({
        where: { payrollId },
        orderBy: { employeeName: "asc" },
        select: {
            employeeName: true,
            employeeNumber: true,
            netPay: true,
            employee: { select: { bank_name: true, account_number: true, account_name: true } },
        },
    });

    const header = ["Employee", "Employee ID", "Bank", "Account number", "Account name", "Net pay (NGN)"];
    const lines = rows.map((r) =>
        [r.employeeName, r.employeeNumber, r.employee.bank_name, r.employee.account_number, r.employee.account_name, r.netPay.toFixed(2)]
            .map(csvCell)
            .join(",")
    );
    const total = rows.reduce((sum, r) => sum.plus(r.netPay), zero());
    lines.push(["Total", "", "", "", "", total.toFixed(2)].map(csvCell).join(","));

    return {
        fileName: `bank-schedule-${payroll.year}-${String(payroll.month).padStart(2, "0")}.csv`,
        csv: `${header.map(csvCell).join(",")}\r\n${lines.join("\r\n")}\r\n`,
        missingBankDetails: rows.filter((r) => !r.employee.bank_name || !r.employee.account_number).length,
    };
};

/* -------------------------------- Overview -------------------------------- */

const summarySelect = {
    id: true,
    month: true,
    year: true,
    status: true,
    totalEmployees: true,
    totalGross: true,
    totalEarnings: true,
    totalPaye: true,
    totalDeductions: true,
    totalNetPay: true,
    processedAt: true,
} satisfies Prisma.MonthlyPayrollSelect;

/** Who could be paid for a month, and who is missing a salary or bank details. */
const readinessFor = async (year: number, month: number) => {
    const periodStart = new Date(Date.UTC(year, month - 1, 1));
    const periodEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const people = await prisma.employee.findMany({
        where: {
            status: { in: PAYABLE_STATUSES },
            OR: [{ hire_date: null }, { hire_date: { lte: periodEnd } }],
            AND: [{ OR: [{ date_exited: null }, { date_exited: { gte: periodStart } }] }],
        },
        select: {
            id: true,
            first_name: true,
            last_name: true,
            bank_name: true,
            account_number: true,
            salaries: {
                where: { effectiveDate: { lte: periodEnd }, OR: [{ endDate: null }, { endDate: { gte: periodStart } }] },
                select: { id: true },
                take: 1,
            },
        },
        orderBy: [{ first_name: "asc" }, { last_name: "asc" }],
    });

    const missingSalary = people.filter((p) => p.salaries.length === 0);
    const ready = people.filter((p) => p.salaries.length > 0);
    const missingBank = ready.filter((p) => !p.bank_name || !p.account_number);

    return {
        employees: people.length,
        ready: ready.length,
        missingSalary: missingSalary.map((p) => ({ id: p.id, name: fullName(p) })),
        missingBankDetails: missingBank.map((p) => ({ id: p.id, name: fullName(p) })),
    };
};

export const getPayrollOverview = async () => {
    const [inProgress, processed, latestAny] = await Promise.all([
        prisma.monthlyPayroll.findFirst({
            where: { status: { in: IN_PROGRESS } },
            orderBy: [{ year: "asc" }, { month: "asc" }],
            select: { ...summarySelect, reviewedBy: true, skippedEmployees: true },
        }),
        prisma.monthlyPayroll.findMany({
            where: { status: "PROCESSED" },
            orderBy: [{ year: "desc" }, { month: "desc" }],
            take: 12,
            select: summarySelect,
        }),
        prisma.monthlyPayroll.findFirst({ orderBy: [{ year: "desc" }, { month: "desc" }], select: { year: true, month: true } }),
    ]);

    // The next month to run: after the latest run, or this month when there's none.
    const now = currentPeriod();
    const nextPeriod = latestAny ? periodFromIndex(periodIndex(latestAny) + 1) : now;
    const canPrepare = periodIndex(nextPeriod) <= periodIndex(now) + 1;

    const thisYear = processed.filter((p) => p.year === now.year);
    const sum = (key: "totalGross" | "totalPaye" | "totalNetPay") =>
        thisYear.reduce((total, p) => total.plus(p[key]), zero()).toFixed(2);

    const readiness = await readinessFor(
        inProgress?.year ?? nextPeriod.year,
        inProgress?.month ?? nextPeriod.month
    );

    return {
        latestPayroll: processed[0] ?? null,
        previousPayroll: processed[1] ?? null,
        inProgressPayroll: inProgress
            ? {
                  ...inProgress,
                  skippedCount: Array.isArray(inProgress.skippedEmployees) ? inProgress.skippedEmployees.length : 0,
                  skippedEmployees: undefined,
              }
            : null,
        nextPeriod: { ...nextPeriod, canPrepare },
        readiness,
        yearToDate: { year: now.year, runs: thisYear.length, totalGross: sum("totalGross"), totalPaye: sum("totalPaye"), totalNetPay: sum("totalNetPay") },
        trend: processed.slice(0, 6).reverse(),
        recentProcessedPayrolls: processed.slice(0, 3),
    };
};
