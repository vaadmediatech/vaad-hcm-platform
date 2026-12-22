import { cn } from "@/lib/utils";
import { Inbox, MailOpen } from "lucide-react";
import { NOTIFICATION_TYPE_META, NOTIFICATION_TYPES } from "../constants/notificationTypes";
import type { NotificationType } from "../types/notifications.types";

interface NotificationFiltersProps {
  unreadOnly: boolean;
  type: NotificationType | null;
  unreadCount: number;
  onUnreadOnlyChange: (unreadOnly: boolean) => void;
  onTypeChange: (type: NotificationType | null) => void;
}

const itemClass = (selected: boolean) =>
  cn(
    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    "max-lg:border max-lg:py-1.5 max-lg:text-xs",
    selected
      ? "bg-primary-light text-primary max-lg:border-primary/30"
      : "text-muted hover:bg-slate-100 hover:text-foreground max-lg:border-border max-lg:bg-white"
  );

/* Left rail on desktop; wraps into chips on smaller screens (no horizontal scrolling). */
const NotificationFilters = ({
  unreadOnly,
  type,
  unreadCount,
  onUnreadOnlyChange,
  onTypeChange,
}: NotificationFiltersProps) => (
  <nav aria-label="Notification filters" className="flex flex-col gap-5 max-lg:gap-3">
    <div>
      <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-muted-light uppercase max-lg:sr-only">
        Inbox
      </p>
      <div className="flex flex-col gap-0.5 max-lg:flex-row max-lg:flex-wrap max-lg:gap-2">
        <button
          type="button"
          aria-pressed={!unreadOnly}
          onClick={() => onUnreadOnlyChange(false)}
          className={itemClass(!unreadOnly)}
        >
          <Inbox aria-hidden="true" className="h-4 w-4" />
          All
        </button>
        <button
          type="button"
          aria-pressed={unreadOnly}
          onClick={() => onUnreadOnlyChange(true)}
          className={itemClass(unreadOnly)}
        >
          <MailOpen aria-hidden="true" className="h-4 w-4" />
          Unread
          {unreadCount > 0 && (
            <span className="ml-auto rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-white tabular-nums max-lg:ml-1">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </div>
    </div>

    <div>
      <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-muted-light uppercase max-lg:sr-only">
        Categories
      </p>
      <div className="flex flex-col gap-0.5 max-lg:flex-row max-lg:flex-wrap max-lg:gap-2">
        <button
          type="button"
          aria-pressed={type === null}
          onClick={() => onTypeChange(null)}
          className={itemClass(type === null)}
        >
          <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
          </span>
          Everything
        </button>
        {NOTIFICATION_TYPES.map((value) => {
          const meta = NOTIFICATION_TYPE_META[value];
          const Icon = meta.icon;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => onTypeChange(value)}
              className={itemClass(type === value)}
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
              {meta.label}
            </button>
          );
        })}
      </div>
    </div>
  </nav>
);

export default NotificationFilters;
