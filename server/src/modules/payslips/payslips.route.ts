import express from "express";
import { authenticate } from "../../middlewares/auth.ts";
import { asyncHandler } from "../../utils/asyncHandler.ts";
import { downloadPayslipController, listMyPayslipsController } from "./payslip.controller.ts";


const payslipsRouter = express.Router();

// Any signed-in user: their own payslips.
payslipsRouter.get("/me", authenticate, asyncHandler(listMyPayslipsController));

// Admin/HR: any payslip. Everyone else: only their own (checked in the service).
payslipsRouter.get("/:payslipId/download", authenticate, asyncHandler(downloadPayslipController));

export default payslipsRouter;
