import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import prisma from "../../config/prisma.ts";
import { emailNotificationCopies, resolveDelivery } from "./notification.preferences.ts";
import { AppError } from "../../errors/appError.ts";
import { CreateNotificationInput, ListNotificationsOptions } from "./notification.types.ts";

type NotificationClient = Prisma.TransactionClient | typeof prisma;

/**
 * Creates one notification. Respects the person's choices in Settings →
 * Notifications: nothing is stored if they turned the category off in-app, and an
 * email copy follows if they turned email on.
 */
export const createNotification = async (
  { userId, title, message, type, link }: CreateNotificationInput,
  client: NotificationClient = prisma
) => {
  return createNotifications([userId], { title, message, type, link }, client);
};

/** Creates the same notification for several people in one query (respecting their choices). */
export const createNotifications = async (
  userIds: string[],
  input: Omit<CreateNotificationInput, "userId">,
  client: NotificationClient = prisma
) => {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return { count: 0 };

  const delivery = await resolveDelivery(unique, input.type);

  // Our own ids, so the email step can check the rows really committed.
  const rows = delivery.inApp.map((userId) => ({
    id: randomUUID(),
    user_id: userId,
    title: input.title,
    message: input.message,
    type: input.type,
    link: input.link ?? null,
  }));

  const result = rows.length > 0 ? await client.notification.createMany({ data: rows }) : { count: 0 };

  emailNotificationCopies({
    recipientIds: delivery.email,
    notificationIds: rows.map((row) => row.id),
    title: input.title,
    message: input.message,
    link: input.link,
  });

  return result;
};

/**
 * Notifications are a side effect: a failure to record one must never undo
 * or fail the action that caused it (approving leave, etc.). Use this for
 * notifications sent after the main work has committed.
 */
export const notifySafely = async (send: () => Promise<unknown>) => {
  try {
    await send();
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
};

/** IDs of active admin and HR staff, the fallback recipients for HR events. */
export const getHrRecipientIds = async (excludeId?: string) => {
  const people = await prisma.employee.findMany({
    where: {
      role: { in: ["admin", "hr"] },
      status: { in: ["active", "unconfirmed"] },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return people.map((p) => p.id);
};

export const getNotifications = async (
  userId: string,
  { page, limit, unreadOnly, type }: ListNotificationsOptions
) => {
  const where: Prisma.NotificationWhereInput = {
    user_id: userId,
    ...(unreadOnly ? { is_read: false } : {}),
    ...(type ? { type } : {}),
  };

  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { user_id: userId, is_read: false } }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    items,
    unreadCount,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

export const getUnreadNotificationCount = async (userId: string) => {
  return prisma.notification.count({
    where: {
      user_id: userId,
      is_read: false,
    },
  });
};

/* Ownership is part of the query, so one user can never touch another's notifications. */
const findOwnNotification = async (notificationId: string, userId: string) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, user_id: userId },
  });

  if (!notification) {
    throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
  }

  return notification;
};

export const markNotificationAsRead = async (notificationId: string, userId: string) => {
  const notification = await findOwnNotification(notificationId, userId);
  if (notification.is_read) return notification;

  return prisma.notification.update({
    where: { id: notificationId },
    data: { is_read: true, read_at: new Date() },
  });
};

export const markNotificationAsUnread = async (notificationId: string, userId: string) => {
  await findOwnNotification(notificationId, userId);

  return prisma.notification.update({
    where: { id: notificationId },
    data: { is_read: false, read_at: null },
  });
};

export const markAllNotificationsAsRead = async (userId: string) => {
  return prisma.notification.updateMany({
    where: { user_id: userId, is_read: false },
    data: { is_read: true, read_at: new Date() },
  });
};

export const deleteNotification = async (notificationId: string, userId: string) => {
  await findOwnNotification(notificationId, userId);

  return prisma.notification.delete({
    where: { id: notificationId },
  });
};

/** Deletes all of a user's read notifications ("Clear read"). */
export const deleteReadNotifications = async (userId: string) => {
  return prisma.notification.deleteMany({
    where: { user_id: userId, is_read: true },
  });
};
