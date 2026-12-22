import { cn } from "@/lib/utils";
import { ArrowUpRight, Circle, CircleCheck, Trash2 } from "lucide-react";
import { NOTIFICATION_TYPE_META } from "../constants/notificationTypes";
import type { AppNotification } from "../types/notifications.types";
import {
  formatNotificationTime,
  formatNotificationTimestamp,
} from "../utils/notificationTime";

interface NotificationItemProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  onToggleRead: (notification: AppNotification) => void;
  onDelete?: (notification: AppNotification) => void;
  /** compact: popover rows; comfortable: inbox page rows. */
  density?: "compact" | "comfortable";
}

const actionButton =
  "flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/*
 * One notification. The whole row opens it; read/unread and delete sit in a small
 * toolbar that appears on hover or keyboard focus (always visible on touch screens).
 */
const NotificationItem = ({
  notification,
  onOpen,
  onToggleRead,
  onDelete,
  density = "compact",
}: NotificationItemProps) => {
  const meta = NOTIFICATION_TYPE_META[notification.type] ?? NOTIFICATION_TYPE_META.SYSTEM;
  const Icon = meta.icon;
  const unread = !notification.is_read;
  const comfortable = density === "comfortable";

  return (
    <li
      className={cn(
        "group relative transition-colors",
        unread ? "bg-primary-light/40 hover:bg-primary-light/70" : "hover:bg-slate-50"
      )}
    >
      {unread && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-primary",
            comfortable ? "left-2" : "left-1.5"
          )}
        />
      )}

      <button
        type="button"
        onClick={() => onOpen(notification)}
        className={cn(
          "flex w-full items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          comfortable ? "py-4 pr-24 pl-6 sm:pl-7" : "py-3 pr-20 pl-4"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-lg",
            comfortable ? "h-10 w-10" : "h-8 w-8",
            meta.tile
          )}
        >
          <Icon className={comfortable ? "h-4.5 w-4.5" : "h-4 w-4"} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="sr-only">{unread ? "Unread: " : ""}</span>
          <span
            className={cn(
              "block truncate text-foreground",
              comfortable ? "text-sm" : "text-[13px]",
              unread ? "font-semibold" : "font-medium"
            )}
          >
            {notification.title}
          </span>

          <span
            className={cn(
              "mt-0.5 block text-muted",
              comfortable ? "line-clamp-3 text-sm leading-5" : "line-clamp-2 text-xs leading-4.5"
            )}
          >
            {notification.message}
          </span>

          <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-light">
            <span className="font-medium text-muted">{meta.label}</span>
            <span aria-hidden="true">·</span>
            <time
              dateTime={notification.created_at}
              title={formatNotificationTimestamp(notification.created_at)}
            >
              {formatNotificationTime(notification.created_at)}
            </time>
            {notification.link && (
              <ArrowUpRight
                aria-hidden="true"
                className="h-3 w-3 text-muted-light transition-colors group-hover:text-primary"
              />
            )}
          </span>
        </span>
      </button>

      <div
        className={cn(
          "absolute flex items-center gap-0.5 rounded-lg border border-border bg-white p-0.5 shadow-xs transition-opacity",
          "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100",
          comfortable ? "top-3.5 right-4" : "top-2.5 right-3"
        )}
      >
        <button
          type="button"
          onClick={() => onToggleRead(notification)}
          className={actionButton}
          aria-label={unread ? `Mark "${notification.title}" as read` : `Mark "${notification.title}" as unread`}
          title={unread ? "Mark as read" : "Mark as unread"}
        >
          {unread ? (
            <CircleCheck aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Circle aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>

        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(notification)}
            className={cn(actionButton, "hover:bg-red-50 hover:text-destructive")}
            aria-label={`Delete "${notification.title}"`}
            title="Delete"
          >
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </li>
  );
};

export default NotificationItem;
