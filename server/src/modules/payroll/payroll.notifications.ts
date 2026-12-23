import { createNotifications, getHrRecipientIds } from "../notifications/notification.service.ts";
import { periodLabel } from "./payroll.service.ts";

/*
 * Payroll notifications, sent after the change has committed (wrap calls in notifySafely).
 * - Reviewed → admin/HR except the reviewer: it needs approving.
 * - Approved → admin/HR except the approver: it's ready to pay.
 * - Paid and payslips generated → each employee whose payslip is ready.
 */

type RunRef = { id: string; month: number; year: number };

const runLink = (id: string) => `/payroll?tab=runs&run=${id}`;

export const notifyPayrollReviewed = async (run: RunRef, reviewerId: string) => {
    await createNotifications(await getHrRecipientIds(reviewerId), {
        type: "PAYSLIP",
        title: "Payroll ready for approval",
        message: `${periodLabel(run.year, run.month)} payroll has been reviewed and needs approval.`,
        link: runLink(run.id),
    });
};

export const notifyPayrollApproved = async (run: RunRef, approverId: string) => {
    await createNotifications(await getHrRecipientIds(approverId), {
        type: "PAYSLIP",
        title: "Payroll approved",
        message: `${periodLabel(run.year, run.month)} payroll is approved and ready to pay.`,
        link: runLink(run.id),
    });
};

/** Tells these employees their payslip for this run is ready. */
export const notifyPayslipsReady = async (run: RunRef, employeeIds: string[]) => {
    await createNotifications(
        employeeIds,
        {
            type: "PAYSLIP",
            title: "Your payslip is ready",
            message: `Your payslip for ${periodLabel(run.year, run.month)} is ready to download.`,
            link: "/my-payslips",
        }
    );
};
