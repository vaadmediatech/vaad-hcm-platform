import type { Request, Response } from "express";
import { z } from "zod";
import prisma from "../../config/prisma.ts";
import { notifySafely } from "../notifications/notification.service.ts";
import { notifyPayslipsReady } from "../payroll/payroll.notifications.ts";
import { generatePayrollPayslips, getMyPayslips, getPayslipDownload, listPayrollPayslips } from "./payslip.service.ts";

const payrollIdSchema = z.object({ payrollId: z.uuid("Invalid payroll ID") });
const payslipIdSchema = z.object({ payslipId: z.uuid("Invalid payslip ID") });
const listQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    search: z.string().trim().max(100).default(""),
});

const ok = (res: Response, data: unknown, message: string) => res.status(200).json({ success: true, message, data });

/** Creates missing or failed payslips of a paid run (admin/HR). */
export const generatePayrollPayslipsController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const result = await generatePayrollPayslips(payrollId);
    if (result.newlyReadyEmployeeIds.length > 0) {
        const payroll = await prisma.monthlyPayroll.findUniqueOrThrow({ where: { id: payrollId }, select: { id: true, month: true, year: true } });
        await notifySafely(() => notifyPayslipsReady(payroll, result.newlyReadyEmployeeIds));
    }
    return ok(
        res,
        result,
        result.failedCount > 0 ? `${result.failedCount} payslip(s) couldn't be created. Try again.` : "Payslips are ready."
    );
};

export const listPayrollPayslipsController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    return ok(res, await listPayrollPayslips(payrollId, listQuerySchema.parse(req.query)), "Payslips retrieved.");
};

export const getMyPayslipsController = async (req: Request, res: Response) =>
    ok(res, await getMyPayslips(req.user!.id), "Your payslips retrieved.");

export const downloadPayslipController = async (req: Request, res: Response) => {
    const { payslipId } = payslipIdSchema.parse(req.params);
    const result = await getPayslipDownload(payslipId, { id: req.user!.id, role: req.user!.role });
    return res.set("Cache-Control", "private, no-store").status(200).json({ success: true, message: "Download link created.", data: result });
};
