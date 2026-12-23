import type { Prisma } from "@prisma/client";
import prisma from "../../config/prisma.ts";
import { signPayslipDownload, uploadFileToS3 } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import type { GeneratePayrollPayslipsResult } from "./payslips.types.ts";
import { renderPayslipPdf } from "./render-payslip-pdf.ts";
import { getOrganizationLogoForPdf } from "../settings/settings.services.ts";

const isStaff = (role: string) => role === "admin" || role === "hr";

/** Shows only the last 4 digits of an account number. */
const maskAccount = (account: string | null) => (account && account.length >= 4 ? `•••• ${account.slice(-4)}` : null);

/**
 * Creates the PDF payslips of a paid run. Safe to run again: ready payslips are kept, and
 * missing or failed ones are retried. One failure doesn't stop the others.
 */
export const generatePayrollPayslips = async (payrollId: string): Promise<GeneratePayrollPayslipsResult> => {
    const payroll = await prisma.monthlyPayroll.findUnique({
        where: { id: payrollId },
        select: { id: true, month: true, year: true, status: true, processedAt: true },
    });
    if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");
    if (payroll.status !== "PROCESSED") {
        throw new AppError("Payslips are created once the payroll is paid.", 409, "PAYROLL_NOT_PROCESSED");
    }

    const employees = await prisma.monthlyPayrollEmployee.findMany({
        where: { payrollId },
        include: {
            components: { orderBy: { annualAmount: "desc" } },
            earnings: true,
            payslip: { select: { storageKey: true, status: true } },
            employee: { select: { bank_name: true, account_number: true, paye_id: true } },
        },
        orderBy: { employeeName: "asc" },
    });

    const companyLogo = await getOrganizationLogoForPdf();
    let generated = 0;
    let failed = 0;
    const newlyReady: string[] = [];

    for (const employee of employees) {
        if (employee.payslip?.status === "GENERATED" && employee.payslip.storageKey) {
            generated++;
            continue;
        }

        try {
            const pdf = await renderPayslipPdf({
                month: payroll.month,
                year: payroll.year,
                paidOn: payroll.processedAt,
                employeeName: employee.employeeName,
                employeeNumber: employee.employeeNumber,
                jobTitle: employee.jobTitle,
                departmentNames: employee.departmentNames,
                bankName: employee.employee.bank_name,
                accountNumber: maskAccount(employee.employee.account_number),
                payeId: employee.employee.paye_id,
                components: employee.components.map((c) => ({ label: c.name, amount: c.monthlyAmount.toFixed(2) })),
                earnings: employee.earnings.map((e) => ({ label: e.name, amount: e.amount.toFixed(2) })),
                monthlyGross: employee.monthlyGross.toFixed(2),
                grossPay: employee.grossPay.toFixed(2),
                paye: employee.paye.toFixed(2),
                otherDeductions: employee.otherDeductions.toFixed(2),
                netPay: employee.netPay.toFixed(2),
                companyLogo,
            });

            const fileName = `payslip-${payroll.year}-${String(payroll.month).padStart(2, "0")}.pdf`;
            const storageKey = `payslips/${payroll.id}/${employee.id}.pdf`;
            await uploadFileToS3(storageKey, pdf, "application/pdf");

            const data = { status: "GENERATED" as const, fileName, storageKey, mimeType: "application/pdf", generatedAt: new Date(), failureReason: null };
            await prisma.payslip.upsert({
                where: { payrollEmployeeId: employee.id },
                create: { payrollEmployeeId: employee.id, ...data },
                update: data,
            });
            generated++;
            newlyReady.push(employee.employeeId);
        } catch (error) {
            failed++;
            console.error(`Payslip for ${employee.employeeName} failed:`, error);
            const failureReason = error instanceof Error ? error.message.slice(0, 500) : "Unknown error";
            await prisma.payslip.upsert({
                where: { payrollEmployeeId: employee.id },
                create: { payrollEmployeeId: employee.id, status: "FAILED", failureReason },
                update: { status: "FAILED", failureReason },
            });
        }
    }

    return { payrollId: payroll.id, totalEmployees: employees.length, readyCount: generated, failedCount: failed, newlyReadyEmployeeIds: newlyReady };
};

type ListPayrollPayslipsParams = { page: number; limit: number; search: string };

/** Everyone in a run with their payslip's state (ready, failed or not created yet). */
export const listPayrollPayslips = async (payrollId: string, { page, limit, search }: ListPayrollPayslipsParams) => {
    const payroll = await prisma.monthlyPayroll.findUnique({
        where: { id: payrollId },
        select: { id: true, month: true, year: true, status: true, processedAt: true, totalEmployees: true },
    });
    if (!payroll) throw new AppError("Payroll not found.", 404, "PAYROLL_NOT_FOUND");

    const where: Prisma.MonthlyPayrollEmployeeWhereInput = {
        payrollId,
        ...(search && {
            OR: [
                { employeeName: { contains: search, mode: "insensitive" } },
                { employeeNumber: { contains: search, mode: "insensitive" } },
            ],
        }),
    };

    const [rows, total, counts] = await Promise.all([
        prisma.monthlyPayrollEmployee.findMany({
            where,
            orderBy: [{ employeeName: "asc" }, { id: "asc" }],
            skip: (page - 1) * limit,
            take: limit,
            select: {
                id: true,
                employeeId: true,
                employeeName: true,
                employeeNumber: true,
                employeeEmail: true,
                jobTitle: true,
                departmentNames: true,
                grossPay: true,
                netPay: true,
                payslip: { select: { id: true, status: true, fileName: true, generatedAt: true, failureReason: true } },
            },
        }),
        prisma.monthlyPayrollEmployee.count({ where }),
        prisma.payslip.groupBy({ by: ["status"], where: { payrollEmployee: { payrollId } }, _count: true }),
    ]);

    const countOf = (status: string) => counts.find((c) => c.status === status)?._count ?? 0;

    return {
        payroll,
        summary: {
            total: payroll.totalEmployees,
            ready: countOf("GENERATED"),
            failed: countOf("FAILED"),
            missing: Math.max(0, payroll.totalEmployees - countOf("GENERATED") - countOf("FAILED")),
        },
        payslips: rows.map(({ payslip, ...row }) => ({
            ...row,
            payslipId: payslip?.id ?? null,
            status: payslip?.status === "GENERATED" ? "READY" : payslip?.status === "FAILED" ? "FAILED" : "NOT_CREATED",
            fileName: payslip?.fileName ?? null,
            generatedAt: payslip?.generatedAt ?? null,
            failureReason: payslip?.failureReason ?? null,
        })),
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
};

/** Your payslips from paid runs, newest first. */
export const getMyPayslips = async (employeeId: string) => {
    const rows = await prisma.monthlyPayrollEmployee.findMany({
        where: { employeeId, payroll: { status: "PROCESSED" } },
        orderBy: [{ payroll: { year: "desc" } }, { payroll: { month: "desc" } }],
        select: {
            id: true,
            grossPay: true,
            paye: true,
            otherDeductions: true,
            netPay: true,
            additionalEarnings: true,
            payroll: { select: { id: true, month: true, year: true, processedAt: true } },
            payslip: { select: { id: true, status: true, generatedAt: true } },
        },
    });

    return rows.map((row) => ({
        id: row.id,
        month: row.payroll.month,
        year: row.payroll.year,
        paidAt: row.payroll.processedAt,
        grossPay: row.grossPay,
        additionalEarnings: row.additionalEarnings,
        paye: row.paye,
        otherDeductions: row.otherDeductions,
        netPay: row.netPay,
        payslipId: row.payslip?.status === "GENERATED" ? row.payslip.id : null,
        generatedAt: row.payslip?.generatedAt ?? null,
    }));
};

/** A short-lived download link. Admin/HR: any payslip. Everyone else: their own. */
export const getPayslipDownload = async (payslipId: string, user: { id: string; role: string }) => {
    const payslip = await prisma.payslip.findUnique({
        where: { id: payslipId },
        select: {
            id: true,
            storageKey: true,
            status: true,
            payrollEmployee: { select: { employeeId: true, payroll: { select: { status: true, month: true, year: true } } } },
        },
    });

    // Someone else's payslip looks the same as a missing one.
    if (!payslip || (!isStaff(user.role) && payslip.payrollEmployee.employeeId !== user.id)) {
        throw new AppError("Payslip not found.", 404, "PAYSLIP_NOT_FOUND");
    }
    if (payslip.status !== "GENERATED" || !payslip.storageKey) {
        throw new AppError("This payslip hasn't been created yet.", 409, "PAYSLIP_NOT_READY");
    }

    const { month, year } = payslip.payrollEmployee.payroll;
    return {
        payslipId: payslip.id,
        downloadUrl: await signPayslipDownload(payslip.storageKey, `payslip-${year}-${String(month).padStart(2, "0")}`),
        expiresIn: 300,
    };
};
