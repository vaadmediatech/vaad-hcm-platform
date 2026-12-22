import { api } from "@/lib";
import type {
  NotificationQueryParams,
  NotificationsPage,
  NotificationsResponse,
} from "../types/notifications.types";

export const getNotifications = async (
  params: NotificationQueryParams = {}
): Promise<NotificationsPage> => {
  const { data } = await api.get<NotificationsResponse>("/api/notifications", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      ...(params.unreadOnly ? { unreadOnly: "true" } : {}),
      ...(params.type ? { type: params.type } : {}),
    },
  });

  return {
    items: data.data,
    unreadCount: data.unreadCount,
    pagination: data.pagination,
  };
};

export const markNotificationRead = async (id: string) => {
  await api.patch(`/api/notifications/${id}/read`);
};

export const markNotificationUnread = async (id: string) => {
  await api.patch(`/api/notifications/${id}/unread`);
};

export const markAllNotificationsRead = async () => {
  await api.patch("/api/notifications/read-all");
};

export const deleteNotification = async (id: string) => {
  await api.delete(`/api/notifications/${id}`);
};

export const clearReadNotifications = async () => {
  await api.delete("/api/notifications/read");
};
