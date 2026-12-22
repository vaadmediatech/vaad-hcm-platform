import { useNavigate } from "react-router-dom";
import type { AppNotification } from "../types/notifications.types";
import { useNotificationActions } from "./useNotificationActions";

/* Opening a notification marks it read and, when it has one, follows its in-app link. */
export const useOpenNotification = () => {
  const navigate = useNavigate();
  const { markRead } = useNotificationActions();

  return (notification: AppNotification, onNavigate?: () => void) => {
    if (!notification.is_read) markRead.mutate(notification.id);

    // Only follow in-app paths; anything else is ignored rather than opened.
    const link = notification.link;
    if (link && link.startsWith("/") && !link.startsWith("//")) {
      onNavigate?.();
      navigate(link);
    }
  };
};
