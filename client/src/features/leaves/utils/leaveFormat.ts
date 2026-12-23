import type { LeaveStatus } from "../types/leave.types";

/*
 * Leave dates are calendar dates ("2026-12-23" or that day at UTC midnight), so they
 * are always formatted in UTC: a date must never shift by a day with the browser's zone.
 */

const DAY_MS = 86_400_000;

const asDate = (value: string | Date) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00.000Z`)
    : new Date(value);

export const formatLeaveDate = (value: string | Date, withYear = true) =>
  asDate(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" }),
    timeZone: "UTC",
  });

/** "3 – 7 Mar 2026", "28 Feb – 3 Mar 2026", "30 Dec 2026 – 2 Jan 2027", or one date. */
export const formatLeaveRange = (start: string | Date, end: string | Date) => {
  const a = asDate(start);
  const b = asDate(end);
  if (a.getTime() === b.getTime()) return formatLeaveDate(a);

  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const sameMonth = sameYear && a.getUTCMonth() === b.getUTCMonth();
  const first = sameMonth
    ? String(a.getUTCDate())
    : formatLeaveDate(a, !sameYear);
  return `${first} – ${formatLeaveDate(b)}`;
};

export const pluralDays = (n: number) => `${Number(n)} ${Number(n) === 1 ? "day" : "days"}`;

/** Today's date in Lagos as YYYY-MM-DD (the server's leave calendar). */
export const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());

const startOfDay = (value: string | Date) => {
  const d = asDate(value);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Whole days from today until `value` (negative when in the past). */
export const daysFromToday = (value: string | Date) =>
  Math.round((startOfDay(value) - startOfDay(todayISO())) / DAY_MS);

/** "Today", "Tomorrow", "In 5 days", "Back tomorrow"… for who's-out lists. */
export const relativeStart = (start: string | Date) => {
  const d = daysFromToday(start);
  if (d <= 0) return "Today";
  if (d === 1) return "Tomorrow";
  return `In ${d} days`;
};

export const relativeReturn = (end: string | Date) => {
  const d = daysFromToday(end);
  if (d <= 0) return "Back tomorrow";
  return `Back ${formatLeaveDate(new Date(startOfDay(end) + DAY_MS), false)}`;
};

/** Monday–Friday days between two YYYY-MM-DD dates (same rule as the server). */
export const countWorkingDays = (start: string, end: string) => {
  if (!start || !end || end < start) return 0;
  let count = 0;
  for (let t = startOfDay(start); t <= startOfDay(end); t += DAY_MS) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
};

export const timeAgo = (value: string | Date) => {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatLeaveDate(value);
};

export const STATUS_META: Record<LeaveStatus, { label: string; badge: string; dot: string }> = {
  pending: { label: "Pending", badge: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  approved: { label: "Approved", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  rejected: { label: "Declined", badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  cancelled: { label: "Cancelled", badge: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
};

export const statusMeta = (status: string) => STATUS_META[status as LeaveStatus] ?? STATUS_META.cancelled;

/** A stable colour per leave type name, for chips and bars. */
const TYPE_COLOURS = [
  { bar: "bg-sky-500", soft: "bg-sky-50 text-sky-700", ring: "stroke-sky-500" },
  { bar: "bg-violet-500", soft: "bg-violet-50 text-violet-700", ring: "stroke-violet-500" },
  { bar: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700", ring: "stroke-emerald-500" },
  { bar: "bg-amber-500", soft: "bg-amber-50 text-amber-700", ring: "stroke-amber-500" },
  { bar: "bg-rose-500", soft: "bg-rose-50 text-rose-700", ring: "stroke-rose-500" },
  { bar: "bg-teal-500", soft: "bg-teal-50 text-teal-700", ring: "stroke-teal-500" },
];

export const typeColour = (name: string) => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TYPE_COLOURS[hash % TYPE_COLOURS.length];
};

/** Who can review a request in the UI (the server enforces the same rule). */
export const canReviewRequest = (
  viewer: { id: string; role: string } | null | undefined,
  employeeId: string
) => {
  if (!viewer || !["admin", "hr", "manager"].includes(viewer.role)) return false;
  return employeeId !== viewer.id || viewer.role === "admin";
};
