const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "Just now", "5m", "3h", "Yesterday", "Mon", "12 Dec", "12 Dec 2025". */
export const formatNotificationTime = (iso: string, now = new Date()) => {
  const date = new Date(iso);
  const diff = Math.max(0, now.getTime() - date.getTime());

  if (diff < MINUTE) return "Just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;

  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / DAY);

  if (dayDiff === 0) return `${Math.floor(diff / HOUR)}h ago`;
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff < 7) return date.toLocaleDateString(undefined, { weekday: "short" });

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
};

/** Full timestamp for tooltips: "Mon, 22 Dec 2026, 09:14". */
export const formatNotificationTimestamp = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Day heading for grouped lists: "Today", "Yesterday", "Earlier this week", or "December 2026". */
export const notificationGroupLabel = (iso: string, now = new Date()) => {
  const date = new Date(iso);
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / DAY);

  if (dayDiff <= 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff < 7) return "Earlier this week";

  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
};

/** Splits a newest-first list into consecutive day groups, keeping order. */
export const groupNotificationsByDay = <T extends { created_at: string }>(
  items: T[],
  now = new Date()
) => {
  const groups: Array<{ label: string; items: T[] }> = [];

  for (const item of items) {
    const label = notificationGroupLabel(item.created_at, now);
    const last = groups[groups.length - 1];

    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return groups;
};
