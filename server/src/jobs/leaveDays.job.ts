import cron from "node-cron";
import { LEAVE_ZONE, processApprovedLeaveDays } from "../modules/leave/leave.year.ts";

/*
 * Daily at 00:20 (Lagos): approved leave days that have passed move from "pending"
 * to "used" in each employee's balance. Also runs once at startup to catch up after
 * downtime. Safe to run twice: each date is recorded once per request.
 */
export const runLeaveDaysJob = async () => {
    try {
        const { requests, days } = await processApprovedLeaveDays();
        if (days > 0) console.log(`Leave days: recorded ${days} day(s) across ${requests} approved request(s).`);
    } catch (error) {
        console.error("Leave days job failed:", error);
    }
};

cron.schedule("20 0 * * *", runLeaveDaysJob, { timezone: LEAVE_ZONE });

void runLeaveDaysJob();
