import { useQuery } from "@tanstack/react-query";
import { getNotifications } from "../api/notification.api";
import { notificationKeys } from "../constants/notificationKeys";
import type { NotificationsPage } from "../types/notifications.types";

/*
 * One small poll (newest notification + unread count) feeds both the header badge
 * and the new-notification sound, so there is a single request every 30 seconds.
 */
export const useNotificationPulse = <T = NotificationsPage>(
  select?: (page: NotificationsPage) => T
) =>
  useQuery({
    queryKey: notificationKeys.pulse(),
    queryFn: () => getNotifications({ limit: 1 }),
    refetchInterval: 30_000,
    select,
  });
