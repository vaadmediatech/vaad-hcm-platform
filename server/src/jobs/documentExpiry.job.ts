import cron from "node-cron";
import prisma from "../config/prisma.ts";
import { createNotifications, getHrRecipientIds } from "../modules/notifications/notification.service.ts";

const TITLE = "Documents need attention";
const WINDOW_DAYS = 30;

/*
 * Daily at 08:00: tell admin and HR, in the app, how many employee documents
 * have expired or will expire within 30 days.
 * Safe to run twice: anyone already notified today is skipped.
 */
export const runDocumentExpiryCheck = async () => {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const windowEnd = new Date(startOfToday);
  windowEnd.setDate(windowEnd.getDate() + WINDOW_DAYS);

  const [expired, expiringSoon] = await Promise.all([
    prisma.employeeDocument.count({ where: { expiryDate: { lt: startOfToday } } }),
    prisma.employeeDocument.count({ where: { expiryDate: { gte: startOfToday, lte: windowEnd } } }),
  ]);

  if (expired === 0 && expiringSoon === 0) {
    console.log("Document expiry check: nothing expired or expiring soon.");
    return;
  }

  const recipients = await getHrRecipientIds();

  const alreadyNotified = await prisma.notification.findMany({
    where: {
      user_id: { in: recipients },
      title: TITLE,
      created_at: { gte: startOfToday },
    },
    select: { user_id: true },
  });
  const skip = new Set(alreadyNotified.map((n) => n.user_id));
  const toNotify = recipients.filter((id) => !skip.has(id));

  if (toNotify.length === 0) return;

  const plural = (n: number) => `${n} ${n === 1 ? "document" : "documents"}`;
  const parts = [
    expired > 0 ? `${plural(expired)} ${expired === 1 ? "has" : "have"} expired` : null,
    expiringSoon > 0 ? `${plural(expiringSoon)} will expire within ${WINDOW_DAYS} days` : null,
  ].filter(Boolean);

  await createNotifications(toNotify, {
    type: "DOCUMENT",
    title: TITLE,
    message: `${parts.join(" and ")}. Review and request renewals.`,
    link: "/documents",
  });

  console.log(`Document expiry check: notified ${toNotify.length} admin/HR user(s).`);
};

// Runs every day at 8:00 AM
cron.schedule("0 8 * * *", async () => {
  try {
    await runDocumentExpiryCheck();
  } catch (error) {
    console.error("Document expiry job failed:", error);
  }
});
