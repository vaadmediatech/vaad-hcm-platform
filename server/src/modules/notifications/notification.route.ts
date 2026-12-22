import { Router } from "express";
import { authenticate } from "../../middlewares/auth.ts";
import {
  deleteNotificationController,
  deleteReadNotificationsController,
  getUnreadNotificationCountController,
  getUserNotifications,
  markAllNotificationsAsReadController,
  markNotificationAsReadController,
  markNotificationAsUnreadController,
} from "./notifiction.controller.ts";

/*
 * Every route acts only on the signed-in user's own notifications
 * (ownership is enforced in the service queries).
 */
const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/", getUserNotifications);
notificationRouter.get("/unread-count", getUnreadNotificationCountController);
notificationRouter.patch("/read-all", markAllNotificationsAsReadController);
notificationRouter.delete("/read", deleteReadNotificationsController);
notificationRouter.patch("/:id/read", markNotificationAsReadController);
notificationRouter.patch("/:id/unread", markNotificationAsUnreadController);
notificationRouter.delete("/:id", deleteNotificationController);

export default notificationRouter;
