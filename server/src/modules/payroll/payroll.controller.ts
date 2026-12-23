import type { Request, Response } from "express";
import { notifySafely } from "../notifications/notification.service.ts";
import { generatePayrollPayslips } from "../payslips/payslip.service.ts";
import { notifyPayrollApproved, notifyPayrollReviewed, notifyPayslipsReady } from "./payroll.notifications.ts";
import {
    approvePayroll,
    calculateMonthlyPayroll,
    deletePayroll,
    getBankSchedule,
    getPayrollById,
    getPayrollOverview,
    getPayrolls,
    preparePayroll,
    processPayroll,
    reopenPayroll,
    reviewPayroll,
} from "./payroll.service.ts";
import { getPayrollQuerySchema, getPayrollsQuerySchema, payrollIdSchema, preparePayrollSchema } from "./payroll.validator.ts";

const ok = (res: Response, data: unknown, message: string, status = 200) => res.status(status).json({ success: true, message, data });
const actorOf = (req: Request) => ({ id: req.user!.id, role: req.user!.role });

export const preparePayrollController = async (req: Request, res: Response) => {
    const { calculate, ...period } = preparePayrollSchema.parse(req.body);
    const payroll = await preparePayroll(period, req.user!.id);
    if (!calculate) return ok(res, payroll, "Payroll prepared.", 201);

    // Prepared even if the calculation fails: the run stays as a draft to fix and retry.
    try {
        const result = await calculateMonthlyPayroll(payroll.id);
        return ok(res, { ...result.payroll, skippedEmployees: result.skippedEmployees, calculationError: null }, "Payroll calculated.", 201);
    } catch (error) {
        const message = error instanceof Error ? error.message : "The calculation failed.";
        return ok(res, { ...payroll, calculationError: message }, "Payroll prepared, but it couldn't be calculated.", 201);
    }
};

export const calculatePayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    return ok(res, await calculateMonthlyPayroll(payrollId), "Payroll calculated.");
};

export const getPayrollByIdController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const query = getPayrollQuerySchema.parse(req.query);
    return ok(res, { payroll: await getPayrollById(payrollId, query) }, "Payroll retrieved.");
};

export const getPayrollsController = async (req: Request, res: Response) =>
    ok(res, await getPayrolls(getPayrollsQuerySchema.parse(req.query)), "Payrolls retrieved.");

export const reviewPayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const payroll = await reviewPayroll(payrollId, actorOf(req));
    await notifySafely(() => notifyPayrollReviewed(payroll, req.user!.id));
    return ok(res, { payroll }, "Payroll marked as reviewed.");
};

export const approvePayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const payroll = await approvePayroll(payrollId, actorOf(req));
    await notifySafely(() => notifyPayrollApproved(payroll, req.user!.id));
    return ok(res, { payroll }, "Payroll approved.");
};

export const reopenPayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    return ok(res, { payroll: await reopenPayroll(payrollId) }, "Payroll reopened.");
};

/** Marks the run as paid, then creates payslips in the background and tells employees. */
export const processPayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const payroll = await processPayroll(payrollId, actorOf(req));

    void (async () => {
        try {
            const result = await generatePayrollPayslips(payroll.id);
            await notifySafely(() => notifyPayslipsReady(payroll, result.newlyReadyEmployeeIds));
        } catch (error) {
            console.error(`Payslips for payroll ${payroll.id} could not be generated:`, error);
        }
    })();

    return ok(res, { payroll }, "Payroll marked as paid. Payslips are being created.");
};

export const deletePayrollController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    await deletePayroll(payrollId);
    return res.status(204).send();
};

export const getBankScheduleController = async (req: Request, res: Response) => {
    const { payrollId } = payrollIdSchema.parse(req.params);
    const { fileName, csv, missingBankDetails } = await getBankSchedule(payrollId);
    return res
        .status(200)
        .set({
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="${fileName}"`,
            "Cache-Control": "private, no-store",
            "X-Missing-Bank-Details": String(missingBankDetails),
            "Access-Control-Expose-Headers": "Content-Disposition, X-Missing-Bank-Details",
        })
        .send(`\uFEFF${csv}`);
};

export const getPayrollOverviewController = async (_req: Request, res: Response) =>
    ok(res, await getPayrollOverview(), "Payroll overview retrieved.");
