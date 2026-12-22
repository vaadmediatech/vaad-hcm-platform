export function getGreeting() {

  const today = new Date();
  const hour = today.getHours();

  if (hour < 12) {
    return "Good Morning";
  }

  if (hour < 17) {
    return "Good Afternoon";
  }

  return "Good Evening";
}

export function formatCurrentDate() {
    
  const today = new Date();

  return today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
/**
 * Leave dates arrive as ISO timestamps at UTC midnight. Read only the
 * calendar date so the day never shifts with the viewer's time zone.
 */
function toCalendarDate(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const shortDateWithYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Dec 21", or "Dec 21, 2027" when not in the current year. */
export function formatShortDate(value: string): string {
  const date = toCalendarDate(value);
  const format = date.getFullYear() === new Date().getFullYear() ? shortDate : shortDateWithYear;
  return format.format(date);
}

/** "Dec 21 – Dec 24", or a single date when start and end match. */
export function formatDateRange(start: string, end: string): string {
  const from = formatShortDate(start);
  const to = formatShortDate(end);
  return from === to ? from : `${from} – ${to}`;
}

/** Time since a start date, e.g. "2 yrs 3 mos", "5 mos", "Starts Jan 6". */
export function formatTenure(startValue: string): string {
  const start = toCalendarDate(startValue);
  const now = new Date();

  if (start > now) return `Starts ${formatShortDate(startValue)}`;

  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;

  if (months < 1) return "Less than a month";

  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (rest) parts.push(`${rest} ${rest === 1 ? "mo" : "mos"}`);
  return parts.join(" ");
}
