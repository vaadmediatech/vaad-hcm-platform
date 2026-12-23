import express from "express";
import { authenticate } from "../../middlewares/auth.ts";
import { downloadPayslipController, getMyPayslipsController } from "./payslip.controller.ts";

/* Admin/HR can download any payslip; everyone else only their own (checked in the service). */
const payslipsRouter = express.Router();
payslipsRouter.use(authenticate);

payslipsRouter.get("/me", getMyPayslipsController);
payslipsRouter.get("/:payslipId/download", downloadPayslipController);

export default payslipsRouter;
