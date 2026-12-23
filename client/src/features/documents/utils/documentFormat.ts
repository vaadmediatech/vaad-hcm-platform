import type {
  ChecklistState,
  DocumentCategory,
  DocumentStatus,
  ExpiryStatus,
  FileExtension,
} from "../types/documents.types";

const DAY_MS = 86_400_000;

/** "12 Jan 2027" for a date-only value (shown as stored, never shifted by time zone). */
export const formatDocDate = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "—";

/** "12 Jan 2027, 14:05" for a timestamp, in local time. */
export const formatDocDateTime = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const timeAgo = (value: string) => {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return formatDocDate(value);
};

/** Today in Lagos as YYYY-MM-DD (the server's calendar). */
export const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

/** Days from today until a date-only value (negative once passed). */
export const daysFromToday = (value: string) =>
  Math.round((new Date(value.slice(0, 10)).getTime() - new Date(todayISO()).getTime()) / DAY_MS);

export const expiryText = (value: string | null, status: ExpiryStatus) => {
  if (!value || status === "none") return "No expiry";
  const days = daysFromToday(value);
  if (days < 0) return `Expired ${formatDocDate(value)}`;
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  if (status === "expiring") return `Expires in ${days} days`;
  return `Valid until ${formatDocDate(value)}`;
};

export const formatSize = (mb: number | null) => {
  if (mb === null || mb === undefined) return "—";
  if (mb < 1) return `${Math.max(1, Math.round(mb * 1024))} KB`;
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
};

export const extensionOf = (fileName: string) => fileName.split(".").pop()?.toLowerCase() ?? "";

export const STATUS_META: Record<DocumentStatus, { label: string; className: string; dot: string }> = {
  pending: { label: "Awaiting review", className: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  approved: { label: "Approved", className: "bg-emerald-50 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-800 ring-rose-200", dot: "bg-rose-500" },
};

export const CHECKLIST_META: Record<ChecklistState, { label: string; className: string; needsAction: boolean }> = {
  missing: { label: "Not uploaded", className: "bg-slate-100 text-slate-700 ring-slate-200", needsAction: true },
  rejected: { label: "Rejected — upload again", className: "bg-rose-50 text-rose-800 ring-rose-200", needsAction: true },
  expired: { label: "Expired — upload a new one", className: "bg-rose-50 text-rose-800 ring-rose-200", needsAction: true },
  pending: { label: "Awaiting review", className: "bg-amber-50 text-amber-800 ring-amber-200", needsAction: false },
  expiring: { label: "Expiring soon", className: "bg-orange-50 text-orange-800 ring-orange-200", needsAction: false },
  approved: { label: "Done", className: "bg-emerald-50 text-emerald-800 ring-emerald-200", needsAction: false },
};

export const CATEGORY_LABEL: Record<DocumentCategory, string> = {
  identity: "Identity",
  contract: "Contract",
  compliance: "Compliance",
  certificate: "Certificate",
  employment: "Employment",
  onboarding: "Onboarding",
  other: "Other",
};

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as DocumentCategory[];

export const EXTENSIONS: FileExtension[] = ["pdf", "jpg", "jpeg", "png", "doc", "docx"];

/** The `accept` attribute for a file input limited to these extensions. */
export const acceptFor = (extensions: string[]) => extensions.map((e) => `.${e}`).join(",");

export const extensionList = (extensions: string[]) =>
  [...new Set(extensions.map((e) => (e === "jpeg" ? "jpg" : e)))].map((e) => e.toUpperCase()).join(", ");
