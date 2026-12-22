const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from today to a YYYY-MM-DD date (negative once it has passed). */
export const daysUntilDate = (isoDate: string, now = new Date()) => {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / DAY_MS);
};

/** "in 23 days", "tomorrow", "today", "3 days ago". */
export const relativeDays = (days: number) => {
  if (days > 1) return `in ${days} days`;
  if (days === 1) return "tomorrow";
  if (days === 0) return "today";
  if (days === -1) return "yesterday";
  return `${Math.abs(days)} days ago`;
};

/** neutral > 30 days · warning ≤ 30 days · overdue once passed. */
export const termUrgency = (days: number) =>
  days < 0 ? "overdue" : days <= 30 ? "warning" : "neutral";
