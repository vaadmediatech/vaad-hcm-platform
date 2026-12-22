import { useNotificationPulse } from "./useNotificationPulse";

const selectUnread = (page: { unreadCount: number }) => page.unreadCount;

export const useUnreadNotificationCount = () => useNotificationPulse(selectUnread);
