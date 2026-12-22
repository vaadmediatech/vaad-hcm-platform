import { Button } from "@/components/ui/button";
import ClearReadDialog from "@/features/notifications/components/ClearReadDialog";
import NotificationFilters from "@/features/notifications/components/NotificationFilters";
import NotificationItem from "@/features/notifications/components/NotificationItem";
import {
  NotificationListEmpty,
  NotificationListError,
  NotificationListSkeleton,
} from "@/features/notifications/components/NotificationStates";
import {
  isNotificationType,
  NOTIFICATION_TYPE_META,
} from "@/features/notifications/constants/notificationTypes";
import { useNotificationActions } from "@/features/notifications/hooks/useNotificationActions";
import { useNotificationFeed } from "@/features/notifications/hooks/useNotificationFeed";
import { useOpenNotification } from "@/features/notifications/hooks/useOpenNotification";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/useUnreadNotificationCount";
import type {
  AppNotification,
  NotificationType,
} from "@/features/notifications/types/notifications.types";
import { groupNotificationsByDay } from "@/features/notifications/utils/notificationTime";
import { CheckCheck, Loader2, Settings, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const PAGE_SIZE = 20;

/* Full notification inbox: filters in the URL (?view=unread&type=LEAVE), day groups, load more. */
const NotificationPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmClear, setConfirmClear] = useState(false);

  const unreadOnly = searchParams.get("view") === "unread";
  const rawType = searchParams.get("type");
  const type: NotificationType | null = isNotificationType(rawType) ? rawType : null;

  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { markRead, markUnread, markAllRead, remove, clearRead } = useNotificationActions();
  const openNotification = useOpenNotification();

  const {
    notifications,
    total,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useNotificationFeed({
    limit: PAGE_SIZE,
    unreadOnly,
    ...(type ? { type } : {}),
  });

  const updateParam = (key: string, value: string | null) =>
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true }
    );

  const toggleRead = (notification: AppNotification) =>
    notification.is_read ? markUnread.mutate(notification.id) : markRead.mutate(notification.id);

  const groups = groupNotificationsByDay(notifications);
  const filtered = unreadOnly || type !== null;
  const typeLabel = type ? NOTIFICATION_TYPE_META[type].label.toLowerCase() : null;

  const emptyTitle = unreadOnly
    ? typeLabel
      ? `No unread ${typeLabel} notifications`
      : undefined
    : typeLabel
      ? `No ${typeLabel} notifications`
      : undefined;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Notifications</h1>
          <p className="mt-1 text-sm text-muted">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.`
              : "You're all caught up."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllRead.mutate()}
            disabled={unreadCount === 0 || markAllRead.isPending}
          >
            <CheckCheck aria-hidden="true" className="h-4 w-4" />
            Mark all read
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmClear(true)}
            disabled={clearRead.isPending}
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
            Clear read
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/settings/notifications" aria-label="Notification settings">
              <Settings aria-hidden="true" className="h-4 w-4" />
              <span className="max-sm:sr-only">Settings</span>
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-4 lg:self-start">
          <NotificationFilters
            unreadOnly={unreadOnly}
            type={type}
            unreadCount={unreadCount}
            onUnreadOnlyChange={(value) => updateParam("view", value ? "unread" : null)}
            onTypeChange={(value) => updateParam("type", value)}
          />
        </aside>

        <section
          aria-label="Notification list"
          className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface shadow-xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <p className="text-xs text-muted" aria-live="polite">
              {isPending
                ? "Loading…"
                : total === 0
                  ? "No notifications"
                  : `Showing ${notifications.length} of ${total}`}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={() => setSearchParams({}, { replace: true })}
                className="rounded text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear filters
              </button>
            )}
          </div>

          {isPending ? (
            <NotificationListSkeleton rows={6} comfortable />
          ) : isError ? (
            <NotificationListError onRetry={() => refetch()} />
          ) : notifications.length === 0 ? (
            <NotificationListEmpty
              caughtUp={unreadOnly}
              title={emptyTitle}
              description={
                filtered && !unreadOnly ? "Try another category or clear the filters." : undefined
              }
            />
          ) : (
            <>
              {groups.map((group) => (
                <section key={group.label} aria-label={group.label}>
                  <h2 className="border-b border-border-light bg-slate-50/80 px-5 py-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
                    {group.label}
                  </h2>
                  <ul className="divide-y divide-border-light">
                    {group.items.map((notification) => (
                      <NotificationItem
                        key={notification.id}
                        notification={notification}
                        density="comfortable"
                        onOpen={(item) => openNotification(item)}
                        onToggleRead={toggleRead}
                        onDelete={(item) => remove.mutate(item.id)}
                      />
                    ))}
                  </ul>
                </section>
              ))}

              <div className="border-t border-border-light px-5 py-4 text-center">
                {hasNextPage ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                  >
                    {isFetchingNextPage && (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    )}
                    {isFetchingNextPage ? "Loading…" : "Load older notifications"}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-light">You've reached the end.</p>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <ClearReadDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        onConfirm={() => clearRead.mutate()}
      />
    </div>
  );
};

export default NotificationPage;
