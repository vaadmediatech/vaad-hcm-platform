import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
  clearReadNotifications,
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationUnread,
} from "../api/notification.api";
import { notificationKeys } from "../constants/notificationKeys";
import type { AppNotification, NotificationsPage } from "../types/notifications.types";

type Feed = InfiniteData<NotificationsPage, number>;
type Snapshot = Array<[readonly unknown[], unknown]>;

/* Apply a change to every cached feed and the badge; returns what to restore on failure. */
const applyOptimistic = async (
  queryClient: QueryClient,
  editItems: (items: AppNotification[]) => AppNotification[],
  unreadDelta: (previous: number) => number
): Promise<Snapshot> => {
  await queryClient.cancelQueries({ queryKey: notificationKeys.all });

  const snapshot = queryClient.getQueriesData({ queryKey: notificationKeys.all }) as Snapshot;

  queryClient.setQueriesData<Feed>({ queryKey: notificationKeys.lists() }, (feed) =>
    feed
      ? {
          ...feed,
          pages: feed.pages.map((page) => ({
            ...page,
            items: editItems(page.items),
            unreadCount: Math.max(0, unreadDelta(page.unreadCount)),
          })),
        }
      : feed
  );

  queryClient.setQueryData<NotificationsPage>(notificationKeys.pulse(), (pulse) =>
    pulse ? { ...pulse, unreadCount: Math.max(0, unreadDelta(pulse.unreadCount)) } : pulse
  );

  return snapshot;
};

const restore = (queryClient: QueryClient, snapshot?: Snapshot) => {
  snapshot?.forEach(([key, data]) => queryClient.setQueryData(key, data));
};

const findCached = (queryClient: QueryClient, id: string) => {
  const feeds = queryClient.getQueriesData<Feed>({ queryKey: notificationKeys.lists() });

  for (const [, feed] of feeds) {
    const match = feed?.pages.flatMap((page) => page.items).find((item) => item.id === id);
    if (match) return match;
  }

  return undefined;
};

/* Read/unread/delete with instant UI; the server result is re-fetched afterwards. */
export const useNotificationActions = () => {
  const queryClient = useQueryClient();
  const settle = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });

  const setRead = (id: string, isRead: boolean) => (items: AppNotification[]) =>
    items.map((item) =>
      item.id === id
        ? { ...item, is_read: isRead, read_at: isRead ? new Date().toISOString() : null }
        : item
    );

  const markRead = useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id: string) => {
      const wasUnread = findCached(queryClient, id)?.is_read === false;
      return applyOptimistic(queryClient, setRead(id, true), (n) => (wasUnread ? n - 1 : n));
    },
    onError: (_error, _id, snapshot) => {
      restore(queryClient, snapshot);
      toast.error("Couldn't mark the notification as read.");
    },
    onSettled: settle,
  });

  const markUnread = useMutation({
    mutationFn: markNotificationUnread,
    onMutate: (id: string) => {
      const wasRead = findCached(queryClient, id)?.is_read === true;
      return applyOptimistic(queryClient, setRead(id, false), (n) => (wasRead ? n + 1 : n));
    },
    onError: (_error, _id, snapshot) => {
      restore(queryClient, snapshot);
      toast.error("Couldn't mark the notification as unread.");
    },
    onSettled: settle,
  });

  const markAllRead = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => {
      const now = new Date().toISOString();
      return applyOptimistic(
        queryClient,
        (items) =>
          items.map((item) => (item.is_read ? item : { ...item, is_read: true, read_at: now })),
        () => 0
      );
    },
    onSuccess: () => toast.success("All notifications marked as read"),
    onError: (_error, _vars, snapshot) => {
      restore(queryClient, snapshot);
      toast.error("Couldn't mark all as read. Please try again.");
    },
    onSettled: settle,
  });

  const remove = useMutation({
    mutationFn: deleteNotification,
    onMutate: (id: string) => {
      const wasUnread = findCached(queryClient, id)?.is_read === false;
      return applyOptimistic(
        queryClient,
        (items) => items.filter((item) => item.id !== id),
        (n) => (wasUnread ? n - 1 : n)
      );
    },
    onError: (_error, _id, snapshot) => {
      restore(queryClient, snapshot);
      toast.error("Couldn't delete the notification.");
    },
    onSettled: settle,
  });

  const clearRead = useMutation({
    mutationFn: clearReadNotifications,
    onMutate: () =>
      applyOptimistic(queryClient, (items) => items.filter((item) => !item.is_read), (n) => n),
    onSuccess: () => toast.success("Read notifications cleared"),
    onError: (_error, _vars, snapshot) => {
      restore(queryClient, snapshot);
      toast.error("Couldn't clear read notifications.");
    },
    onSettled: settle,
  });

  return { markRead, markUnread, markAllRead, remove, clearRead };
};
