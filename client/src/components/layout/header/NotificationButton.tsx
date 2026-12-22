import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import NotificationPopover from "@/features/notifications/components/NotificationPopover";
import { useUnreadNotificationCount } from "@/features/notifications/hooks/useUnreadNotificationCount";
import { cn } from "@/lib/utils";
import { Bell } from "lucide-react";
import { useState } from "react";

/* Bell with the real unread count; opens a popover anchored under it. */
const NotificationButton = () => {
  const [open, setOpen] = useState(false);
  const { data: unread = 0 } = useUnreadNotificationCount();

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          className={cn(
            "relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open && "bg-slate-100 text-foreground"
          )}
        >
          <Bell aria-hidden="true" className="h-4.5 w-4.5" />

          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-surface tabular-nums"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="w-[min(400px,calc(100vw-1.5rem))] gap-0 overflow-hidden rounded-xl border border-border bg-white p-0 shadow-lg ring-0"
      >
        <NotificationPopover onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
};

export default NotificationButton;
