import { NotificationType } from "@prisma/client";
import prisma from "../../config/prisma.ts";
import { sendMailSafely } from "../../config/mailer.ts";
import { notificationEmail } from "./notification.emails.ts";
import { BLOCKED_STATUSES } from "../auth/auth.sessions.ts";

/*
 * Per-person notification choices (Settings → Notifications). A category with no
 * row uses the default: in-app on, email on. Security notices can't be turned off.
 */

/** Categories people can change, in display order. ATTENDANCE and SYSTEM are not sent today. */
export const CONFIGURABLE_TYPES: NotificationType[] = [
  "LEAVE",
  "DOCUMENT",
  "PAYSLIP",
  "EMPLOYEE",
  "DEPARTMENT",
  "ONBOARDING",
];

/** Always delivered in-app and by email. */
export const LOCKED_TYPES: NotificationType[] = ["SECURITY"];

const DEFAULT = { inApp: true, email: true };

export const getMyNotificationPreferences = async (employeeId: string) => {
  const rows = await prisma.notificationPreference.findMany({ where: { employeeId } });
  const byType = new Map(rows.map((row) => [row.type, row]));

  return [
    ...CONFIGURABLE_TYPES.map((type) => ({
      type,
      inApp: byType.get(type)?.inApp ?? DEFAULT.inApp,
      email: byType.get(type)?.email ?? DEFAULT.email,
      locked: false,
    })),
    ...LOCKED_TYPES.map((type) => ({ type, inApp: true, email: true, locked: true })),
  ];
};

export const updateMyNotificationPreferences = async (
  employeeId: string,
  preferences: { type: NotificationType; inApp: boolean; email: boolean }[]
) => {
  const editable = preferences.filter((p) => CONFIGURABLE_TYPES.includes(p.type));

  await prisma.$transaction(
    editable.map((p) =>
      prisma.notificationPreference.upsert({
        where: { employeeId_type: { employeeId, type: p.type } },
        create: { employeeId, type: p.type, inApp: p.inApp, email: p.email },
        update: { inApp: p.inApp, email: p.email },
      })
    )
  );

  return getMyNotificationPreferences(employeeId);
};

/** Of these people, who wants this category in-app, and who wants it by email. */
export const resolveDelivery = async (userIds: string[], type: NotificationType) => {
  if (LOCKED_TYPES.includes(type)) return { inApp: userIds, email: userIds };

  const rows = await prisma.notificationPreference.findMany({
    where: { employeeId: { in: userIds }, type },
    select: { employeeId: true, inApp: true, email: true },
  });
  const byId = new Map(rows.map((row) => [row.employeeId, row]));

  return {
    inApp: userIds.filter((id) => byId.get(id)?.inApp ?? DEFAULT.inApp),
    email: userIds.filter((id) => byId.get(id)?.email ?? DEFAULT.email),
  };
};

/** Wait before emailing, so a notification created inside a transaction has committed (or rolled back). */
const EMAIL_DELAY_MS = 5000;

/**
 * Emails a copy of a notification to the people who asked for email. Runs in the
 * background after a short delay, and only for notifications that were really
 * saved (a rolled-back transaction leaves nothing to email about).
 *
 * `notificationIds` are checked when given; for people who muted the category
 * in-app there is no row, so their email is sent as long as the action succeeded
 * for the others (or, with no rows at all, unconditionally).
 */
export const emailNotificationCopies = (input: {
  recipientIds: string[];
  notificationIds: string[];
  title: string;
  message: string;
  link?: string | null;
}) => {
  if (input.recipientIds.length === 0) return;

  setTimeout(async () => {
    try {
      if (input.notificationIds.length > 0) {
        const saved = await prisma.notification.count({ where: { id: { in: input.notificationIds } } });
        if (saved === 0) return; // the action was rolled back
      }

      const people = await prisma.employee.findMany({
        where: { id: { in: input.recipientIds }, status: { notIn: BLOCKED_STATUSES } },
        select: { email: true, first_name: true },
      });

      for (const person of people) {
        const mail = await notificationEmail({
          to: person.email,
          firstName: person.first_name,
          title: input.title,
          message: input.message,
          link: input.link,
        });
        await sendMailSafely(mail);
      }
    } catch (error) {
      console.error("[mail] Failed to email notification copies:", error);
    }
  }, EMAIL_DELAY_MS).unref?.();
};
