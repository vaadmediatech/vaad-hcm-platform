import cron from "node-cron";
import { DateTime } from "luxon";
import { LEAVE_ZONE } from "../modules/leave/leave.year.ts";
import { syncLeaveBalances } from "../modules/leave/leave.eligibility.ts";
import prisma from "../config/prisma.ts";

/*
 * Leave balances, daily at 00:05 (Lagos) and once at startup:
 * - on 1 January (or the first run after it) every eligible employee gets the new
 *   year's balance for each leave type, with any carry-over the type allows;
 * - people who reach a leave type's minimum months of service get its balance;
 * - balances nobody is eligible for any more, and that were never used, are removed.
 * Safe to run twice: balances with days used or booked are never changed.
 */
export const leaveBalanceResetJob = async () => {
    try {
        const year = DateTime.now().setZone(LEAVE_ZONE).year;
        const { created, removed } = await syncLeaveBalances(prisma, { year });
        if (created > 0 || removed > 0) {
            console.log(`Leave balances ${year}: created ${created}, removed ${removed}.`);
        }
    } catch (error) {
        console.error("Leave balance job failed:", error);
    }
};

cron.schedule("5 0 * * *", leaveBalanceResetJob, { timezone: LEAVE_ZONE });

void leaveBalanceResetJob();
