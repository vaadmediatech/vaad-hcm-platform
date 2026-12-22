import cron from "node-cron";
import prisma from "../config/prisma.ts";
import { daysUntil, todayAsDbDate } from "../modules/employees/contract.service.ts";
import { createNotifications, getHrRecipientIds } from "../modules/notifications/notification.service.ts";

/**
 * Days before the due date on which the new hire is nudged, and how often people
 * are told about overdue onboarding (the day after, then weekly).
 */
const DUE_SOON = new Set([3, 1, 0]);
const isOverdueMilestone = (daysLeft: number) => daysLeft < 0 && (-daysLeft - 1) % 7 === 0;

const formatDay = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/*
 * Daily at 08:30: remind people who are still onboarding.
 * - Due in 3 days, tomorrow or today: the new hire.
 * - Overdue (the day after the due date, then every 7 days): the new hire, their
 *   manager and admin/HR.
 * Safe to run twice: anyone already sent today's reminder for that person is skipped.
 */
export const runOnboardingReminders = async () => {
  const today = todayAsDbDate();

  const runs = await prisma.onboardingAssignment.findMany({
    where: { status: "IN_PROGRESS", employee: { status: { in: ["active", "unconfirmed"] } } },
    select: {
      dueDate: true,
      employee: { select: { id: true, first_name: true, last_name: true, manager_id: true } },
    },
  });

  const due = runs
    .map((run) => ({ ...run, daysLeft: daysUntil(run.dueDate, today) }))
    .filter(({ daysLeft }) => DUE_SOON.has(daysLeft) || isOverdueMilestone(daysLeft));

  if (due.length === 0) {
    console.log("Onboarding reminders: none due today.");
    return;
  }

  const hr = await getHrRecipientIds();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  let sent = 0;

  const sendOnce = async (recipients: string[], message: { title: string; message: string; link: string }) => {
    const unique = [...new Set(recipients)];
    if (!unique.length) return;
    const already = await prisma.notification.findMany({
      where: { user_id: { in: unique }, title: message.title, link: message.link, created_at: { gte: startOfToday } },
      select: { user_id: true },
    });
    const skip = new Set(already.map((row) => row.user_id));
    const toNotify = unique.filter((id) => !skip.has(id));
    if (!toNotify.length) return;
    await createNotifications(toNotify, { type: "ONBOARDING", ...message });
    sent += toNotify.length;
  };

  for (const { employee, dueDate, daysLeft } of due) {
    const name = `${employee.first_name} ${employee.last_name}`;
    const when = formatDay(dueDate);

    if (daysLeft >= 0) {
      await sendOnce([employee.id], {
        title: daysLeft === 0 ? "Onboarding due today" : daysLeft === 1 ? "Onboarding due tomorrow" : `Onboarding due in ${daysLeft} days`,
        message: `Finish your onboarding materials by ${when}.`,
        link: "/onboarding",
      });
      continue;
    }

    await sendOnce([employee.id], {
      title: "Your onboarding is overdue",
      message: `Your onboarding was due on ${when}. Please finish the remaining materials.`,
      link: "/onboarding",
    });

    await sendOnce(
      [...hr, employee.manager_id].filter((id): id is string => !!id && id !== employee.id),
      {
        title: "Onboarding overdue",
        message: `${name}'s onboarding was due on ${when} and isn't finished yet.`,
        link: `/onboarding?tab=team&employee=${employee.id}`,
      }
    );
  }

  console.log(`Onboarding reminders: sent ${sent} notification(s) for ${due.length} person(s).`);
};

// Runs every day at 8:30 AM
cron.schedule("30 8 * * *", async () => {
  try {
    await runOnboardingReminders();
  } catch (error) {
    console.error("Onboarding reminder job failed:", error);
  }
});
