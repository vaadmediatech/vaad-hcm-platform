import { processApprovedLeaveDays } from "../modules/leave/leave.year.ts";

/* Manual run of the daily leave-days job: `npx tsx src/scripts/process-active-leaves.ts` */
const run = async () => {
    try {
        const result = await processApprovedLeaveDays();
        console.log("Leave processing completed:", result);
        process.exit(0);
    } catch (error) {
        console.error("Leave processing failed:", error);
        process.exit(1);
    }
};

run();
