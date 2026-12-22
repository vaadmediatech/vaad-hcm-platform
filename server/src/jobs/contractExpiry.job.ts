import cron from "node-cron";
import prisma from "../config/prisma.ts";
import {
  daysUntil,
  getCurrentFixedTermStaff,
  todayAsDbDate,
} from "../modules/employees/contract.service.ts";
import { createNotifications, getHrRecipientIds } from "../modules/notifications/notification.service.ts";

/** Days before the end date on which HR and the manager are reminded. -1 = ended yesterday, still active. */
const MILESTONES = new Set([30, 14, 7, 1, 0, -1]);

const termLabel = (type: string) => (type === "intern" ? "Internship" : "Contract");

const titleFor = (type: string, daysLeft: number) => {
  const term = termLabel(type);
  if (daysLeft > 1) return `${term} ends in ${daysLeft} days`;
  if (daysLeft === 1) return `${term} ends tomorrow`;
  if (daysLeft === 0) return `${term} ends today`;
  return `${term} ended, still active`;
};

const formatDay = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/*
 * Daily at 08:15: remind admin/HR and the line manager as a contract or internship
 * approaches its end date (30, 14, 7, 1 and 0 days before, and the day after if the
 * person is still active).
 * Safe to run twice: a recipient already sent today's reminder for that person is skipped.
 */
export const runContractExpiryCheck = async () => {
  const today = todayAsDbDate();
  const staff = await getCurrentFixedTermStaff();

  const due = staff
    .map((employee) => ({ employee, daysLeft: daysUntil(employee.contract_end_date!, today) }))
    .filter(({ daysLeft }) => MILESTONES.has(daysLeft));

  if (due.length === 0) {
    console.log("Contract expiry check: no reminders due today.");
    return;
  }

  const hrRecipients = await getHrRecipientIds();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  let sent = 0;

  for (const { employee, daysLeft } of due) {
    const link = `/employees/${employee.id}`;
    const title = titleFor(employee.employment_type, daysLeft);
    const recipients = [...new Set([...hrRecipients, employee.manager_id].filter(Boolean) as string[])];

    const alreadyNotified = await prisma.notification.findMany({
      where: { user_id: { in: recipients }, link, title, created_at: { gte: startOfToday } },
      select: { user_id: true },
    });
    const skip = new Set(alreadyNotified.map((n) => n.user_id));
    const toNotify = recipients.filter((id) => !skip.has(id));
    if (toNotify.length === 0) continue;

    const name = `${employee.first_name} ${employee.last_name}`;
    const term = termLabel(employee.employment_type).toLowerCase();
    const when = formatDay(employee.contract_end_date!);
    const message =
      daysLeft >= 0
        ? `${name}'s ${term} ends on ${when}. Renew it, convert them to permanent staff, or record their exit.`
        : `${name}'s ${term} ended on ${when} but they are still marked active. Renew it or record their exit.`;

    await createNotifications(toNotify, { type: "EMPLOYEE", title, message, link });
    sent += toNotify.length;
  }

  console.log(`Contract expiry check: sent ${sent} reminder(s) for ${due.length} employee(s).`);
};

// Runs every day at 8:15 AM
cron.schedule("15 8 * * *", async () => {
  try {
    await runContractExpiryCheck();
  } catch (error) {
    console.error("Contract expiry job failed:", error);
  }
});
