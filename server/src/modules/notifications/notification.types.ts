import { NotificationType } from "@prisma/client";

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  /** In-app path the notification opens, e.g. "/leave" or "/employees/<id>". */
  link?: string | null;
}

export interface ListNotificationsOptions {
  page: number;
  limit: number;
  unreadOnly: boolean;
  type?: NotificationType;
}
