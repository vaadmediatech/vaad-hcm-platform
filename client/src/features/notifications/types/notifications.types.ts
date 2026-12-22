export type NotificationType =
  | "LEAVE"
  | "DOCUMENT"
  | "ATTENDANCE"
  | "PAYSLIP"
  | "DEPARTMENT"
  | "EMPLOYEE"
  | "ONBOARDING"
  | "SECURITY"
  | "SYSTEM";

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  /** In-app path to open when the notification is clicked. */
  link: string | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface NotificationsPage {
  items: AppNotification[];
  unreadCount: number;
  pagination: NotificationPagination;
}

export interface NotificationsResponse {
  success: boolean;
  data: AppNotification[];
  unreadCount: number;
  pagination: NotificationPagination;
}

export interface NotificationQueryParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  type?: NotificationType;
}

/** Filters for a notification feed (everything but the page). */
export type NotificationFeedFilters = Omit<NotificationQueryParams, "page">;
