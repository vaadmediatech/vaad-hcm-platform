import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { getNotifications } from "../api/notification.api";
import { notificationKeys } from "../constants/notificationKeys";
import type { NotificationFeedFilters } from "../types/notifications.types";

interface FeedOptions {
  enabled?: boolean;
}

/* A paged notification feed; call fetchNextPage() for "Load more". */
export const useNotificationFeed = (
  filters: NotificationFeedFilters,
  { enabled = true }: FeedOptions = {}
) => {
  const query = useInfiniteQuery({
    queryKey: notificationKeys.list(filters),
    queryFn: ({ pageParam }) => getNotifications({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage ? lastPage.pagination.page + 1 : undefined,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    enabled,
  });

  const pages = query.data?.pages ?? [];

  return {
    ...query,
    notifications: pages.flatMap((page) => page.items),
    total: pages[0]?.pagination.total ?? 0,
  };
};
