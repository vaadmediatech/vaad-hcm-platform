import { Request, Response } from "express";
import { AppError } from "../../errors/appError.ts";
import {
  deleteNotification,
  deleteReadNotifications,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markNotificationAsUnread,
} from "./notification.service.ts";
import { listNotificationsQuerySchema, notificationIdParamsSchema } from "./notification.validator.ts";

const requireUser = (req: Request) => {
  if (!req.user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  return req.user;
};

/* GET /api/notifications?page=&limit=&unreadOnly=&type= */
export const getUserNotifications = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const query = listNotificationsQuerySchema.parse(req.query);

  const result = await getNotifications(user.id, query);

  return res.status(200).json({
    success: true,
    data: result.items,
    unreadCount: result.unreadCount,
    pagination: result.pagination,
  });
};

export const getUnreadNotificationCountController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const count = await getUnreadNotificationCount(user.id);

  return res.status(200).json({ success: true, data: { count } });
};

export const markNotificationAsReadController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const { id } = notificationIdParamsSchema.parse(req.params);

  const notification = await markNotificationAsRead(id, user.id);

  return res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
};

export const markNotificationAsUnreadController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const { id } = notificationIdParamsSchema.parse(req.params);

  const notification = await markNotificationAsUnread(id, user.id);

  return res.status(200).json({
    success: true,
    message: "Notification marked as unread",
    data: notification,
  });
};

export const markAllNotificationsAsReadController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const result = await markAllNotificationsAsRead(user.id);

  return res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: { count: result.count },
  });
};

export const deleteNotificationController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const { id } = notificationIdParamsSchema.parse(req.params);

  await deleteNotification(id, user.id);

  return res.status(200).json({ success: true, message: "Notification deleted" });
};

export const deleteReadNotificationsController = async (req: Request, res: Response) => {
  const user = requireUser(req);
  const result = await deleteReadNotifications(user.id);

  return res.status(200).json({
    success: true,
    message: "Read notifications cleared",
    data: { count: result.count },
  });
};
