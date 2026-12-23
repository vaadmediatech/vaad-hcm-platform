import cron from "node-cron";
import prisma from "../config/prisma.ts";
import { createNotification, createNotifications, getHrRecipientIds } from "../modules/notifications/notification.service.ts";
import { DOCUMENT_ZONE, EXPIRY_WINDOW_DAYS, documentToday, getExpiryAlerts } from "../modules/documents/document.service.ts";

const HR_TITLE = "Documents need attention";

/** Days before expiry when the owner is reminded (0 = the day it expires). */
const OWNER_MILESTONES = [30, 7, 0];

/*
 * Daily at 08:00 (Lagos):
 * - admin/HR get one summary of current documents (newest per person and type) of
 *   current staff that have expired or expire within 30 days;
 * - each owner is reminded 30 and 7 days before their document expires, and on the day.
 * Safe to run twice: each message is sent at most once (per day for the summary, per
 * document and milestone for owners).
 */
export const runDocumentExpiryCheck = async () => {
  const today = documentToday();
  const { expiring, expired } = await getExpiryAlerts();

  if (expired.length > 0 || expiring.length > 0) {
    const recipients = await getHrRecipientIds();
    const already = await prisma.notification.findMany({
      where: { user_id: { in: recipients }, title: HR_TITLE, created_at: { gte: today } },
      select: { user_id: true },
    });
    const skip = new Set(already.map((n) => n.user_id));
    const toNotify = recipients.filter((id) => !skip.has(id));

    if (toNotify.length > 0) {
      const plural = (n: number) => `${n} ${n === 1 ? "document" : "documents"}`;
      const parts = [
        expired.length > 0 ? `${plural(expired.length)} ${expired.length === 1 ? "has" : "have"} expired` : null,
        expiring.length > 0 ? `${plural(expiring.length)} will expire within ${EXPIRY_WINDOW_DAYS} days` : null,
      ].filter(Boolean);

      await createNotifications(toNotify, {
        type: "DOCUMENT",
        title: HR_TITLE,
        message: `${parts.join(" and ")}. Ask the people concerned for new copies.`,
        link: "/documents?tab=overview",
      });
    }
  }

  // Owner reminders, at fixed milestones only.
  let reminded = 0;
  for (const document of [...expiring, ...expired]) {
    if (!OWNER_MILESTONES.includes(document.days_left)) continue;

    const title =
      document.days_left === 0
        ? `Your ${document.documentType.name} expires today`
        : `Your ${document.documentType.name} expires in ${document.days_left} days`;
    const link = `/my-documents?doc=${document.id}`;

    const sent = await prisma.notification.findFirst({
      where: { user_id: document.employeeId, title, link },
      select: { id: true },
    });
    if (sent) continue;

    await createNotification({
      userId: document.employeeId,
      type: "DOCUMENT",
      title,
      message: "Please upload a renewed copy so your records stay up to date.",
      link,
    });
    reminded++;
  }

  if (expired.length || expiring.length || reminded) {
    console.log(
      `Document expiry check: ${expired.length} expired, ${expiring.length} expiring soon, ${reminded} owner reminder(s).`
    );
  }
};

cron.schedule(
  "0 8 * * *",
  async () => {
    try {
      await runDocumentExpiryCheck();
    } catch (error) {
      console.error("Document expiry job failed:", error);
    }
  },
  { timezone: DOCUMENT_ZONE }
);
