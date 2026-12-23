import express from "express";
import { authenticate } from "../../middlewares/auth.ts";
import { requireRoles } from "../../middlewares/role.ts";
import {
    approvePayrollController,
    calculatePayrollController,
    deletePayrollController,
    getBankScheduleController,
    getPayrollByIdController,
    getPayrollOverviewController,
    getPayrollsController,
    preparePayrollController,
    processPayrollController,
    reopenPayrollController,
    reviewPayrollController,
} from "./payroll.controller.ts";
import { generatePayrollPayslipsController, listPayrollPayslipsController } from "../payslips/payslip.controller.ts";

/* Payroll is admin/HR only. Employees see their own pay through /api/payslips/me. */
const payrollRouter = express.Router();
payrollRouter.use(authenticate, requireRoles("admin", "hr"));

payrollRouter.get("/overview", getPayrollOverviewController);
payrollRouter.get("/", getPayrollsController);
payrollRouter.post("/prepare", preparePayrollController);

payrollRouter.get("/:payrollId", getPayrollByIdController);
payrollRouter.delete("/:payrollId", deletePayrollController);
payrollRouter.post("/:payrollId/calculate", calculatePayrollController);
payrollRouter.patch("/:payrollId/review", reviewPayrollController);
payrollRouter.patch("/:payrollId/approve", approvePayrollController);
payrollRouter.patch("/:payrollId/reopen", reopenPayrollController);
payrollRouter.post("/:payrollId/process", processPayrollController);
payrollRouter.get("/:payrollId/bank-schedule", getBankScheduleController);

payrollRouter.get("/:payrollId/payslips", listPayrollPayslipsController);
payrollRouter.post("/:payrollId/payslips/generate", generatePayrollPayslipsController);

export default payrollRouter;
