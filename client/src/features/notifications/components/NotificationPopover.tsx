import { cn } from "@/lib/utils";
import { ArrowRight, CheckCheck, Settings } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useNotificationActions } from "../hooks/useNotificationActions";
import { useNotificationFeed } from "../hooks/useNotificationFeed";
import { useOpenNotification } from "../hooks/useOpenNotification";
import { useUnreadNotificationCount } from "../hooks/useUnreadNotificationCount";
import type { AppNotification } from "../types/notifications.types";
import { groupNotificationsByDay } from "../utils/notificationTime";
import NotificationItem from "./NotificationItem";
import {
  NotificationListEmpty,
  NotificationListError,
  NotificationListSkeleton,
} from "./NotificationStates";

const POPOVER_LIMIT = 8;

type Tab = "all" | "unread";

interface NotificationPopoverProps {
  onClose: () => void;
}

/* Body of the bell popover: header, All/Unread tabs, the latest items, and a link to the inbox. */
const NotificationPopover = ({ onClose }: NotificationPopoverProps) => {
  const [tab, setTab] = useState<Tab>("all");
  const { data: unread = 0 } = useUnreadNotificationCount();
  const { markRead, markUnread, markAllRead, remove } = useNotificationActions();
  const openNotification = useOpenNotification();

  const { notifications, total, isPending, isError, refetch } = useNotificationFeed({
    limit: POPOVER_LIMIT,
    unreadOnly: tab === "unread",
  });

  const toggleRead = (notification: AppNotification) =>
    notification.is_read ? markUnread.mutate(notification.id) : markRead.mutate(notification.id);

  const groups = groupNotificationsByDay(notifications);
  const hidden = Math.max(0, total - notifications.length);

  const tabs: Array<{ id: Tab; label: string; count?: number }> = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread", count: unread },
  ];

  return (
    <div className="flex max-h-[min(560px,calc(100vh-5rem))] flex-col">
      <header className="flex items-center justify-between gap-3 px-4 pt-3.5">
        <h2 className="text-sm font-semibold text-foreground">Notifications</h2>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={unread === 0 || markAllRead.isPending}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-primary transition-colors hover:bg-primary-light disabled:pointer-events-none disabled:text-muted-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CheckCheck aria-hidden="true" className="h-3.5 w-3.5" />
            Mark all read
          </button>

          <Link
            to="/settings/notifications"
            onClick={onClose}
            aria-label="Notification settings"
            title="Notification settings"
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Settings aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <div role="tablist" aria-label="Filter notifications" className="mt-2 flex gap-4 border-b border-border px-4">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.id)}
              className={cn(
                "relative -mb-px flex items-center gap-1.5 border-b-2 pt-1 pb-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              {item.label}
              {item.count !== undefined && item.count > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums",
                    selected ? "bg-primary text-white" : "bg-slate-100 text-muted"
                  )}
                >
                  {item.count > 99 ? "99+" : item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain sidebar-scroll">
        {isPending ? (
          <NotificationListSkeleton rows={4} />
        ) : isError ? (
          <NotificationListError onRetry={() => refetch()} />
        ) : notifications.length === 0 ? (
          <NotificationListEmpty caughtUp={tab === "unread"} />
        ) : (
          groups.map((group) => (
            <section key={group.label} aria-label={group.label}>
              <h3 className="sticky top-0 z-10 bg-white/95 px-4 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-light uppercase backdrop-blur">
                {group.label}
              </h3>
              <ul className="divide-y divide-border-light">
                {group.items.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onOpen={(item) => openNotification(item, onClose)}
                    onToggleRead={toggleRead}
                    onDelete={(item) => remove.mutate(item.id)}
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <footer className="border-t border-border bg-slate-50/60 p-1.5">
        <Link
          to="/notifications"
          onClick={onClose}
          className="flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-medium text-foreground transition-colors hover:bg-white hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {hidden > 0 ? `View all notifications (${hidden} more)` : "Open notification inbox"}
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </div>
  );
};

export default NotificationPopover;
