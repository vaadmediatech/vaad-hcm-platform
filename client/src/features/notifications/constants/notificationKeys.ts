import type { NotificationFeedFilters } from "../types/notifications.types";

/* Every notification query lives under ["notifications"], so one invalidation refreshes all. */
export const notificationKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  list: (filters: NotificationFeedFilters) =>
    [...notificationKeys.lists(), filters] as const,
  /** Newest notification + unread count, polled for the badge and the sound. */
  pulse: () => [...notificationKeys.all, "pulse"] as const,
};
