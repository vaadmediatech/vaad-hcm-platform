import { isAxiosError } from "axios";
import {
  BookOpenText,
  Building2,
  FileText,
  GraduationCap,
  Link2,
  Presentation,
  ScrollText,
  ShieldCheck,
  Shapes,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { ItemStatus, OnboardingMaterialType, OnboardingSection } from "../types/onboarding.types";

export const SECTION_ORDER: OnboardingSection[] = ["COMPANY", "POLICIES", "ROLE_TRAINING", "OTHER"];

export const SECTION_META: Record<OnboardingSection, { label: string; description: string; icon: LucideIcon }> = {
  COMPANY: { label: "Company", description: "Who we are and how we work.", icon: Building2 },
  POLICIES: { label: "Policies", description: "Rules everyone reads and signs off.", icon: ShieldCheck },
  ROLE_TRAINING: { label: "Role training", description: "The skills and tools for the job.", icon: GraduationCap },
  OTHER: { label: "Other", description: "Anything else worth knowing.", icon: Shapes },
};

export const TYPE_META: Record<OnboardingMaterialType, { label: string; icon: LucideIcon; tile: string }> = {
  DOCUMENT: { label: "Document", icon: FileText, tile: "bg-sky-50 text-sky-700" },
  VIDEO: { label: "Video", icon: Video, tile: "bg-rose-50 text-rose-700" },
  SLIDES: { label: "Slides", icon: Presentation, tile: "bg-amber-50 text-amber-700" },
  LINK: { label: "Link", icon: Link2, tile: "bg-indigo-50 text-indigo-700" },
  PAGE: { label: "Page", icon: BookOpenText, tile: "bg-emerald-50 text-emerald-700" },
};

export const SIGN_OFF_ICON = ScrollText;

export const STATUS_META: Record<ItemStatus, { label: string; className: string }> = {
  not_started: { label: "Not started", className: "bg-slate-100 text-slate-600" },
  opened: { label: "In progress", className: "bg-amber-50 text-amber-800" },
  completed: { label: "Done", className: "bg-emerald-50 text-emerald-700" },
  signed: { label: "Signed off", className: "bg-emerald-50 text-emerald-700" },
};

/** Guess a display type from a pasted link. */
export const typeFromUrl = (url: string): OnboardingMaterialType => {
  const value = url.toLowerCase();
  if (/youtube\.com|youtu\.be|vimeo\.com|loom\.com|\.mp4($|\?)/.test(value)) return "VIDEO";
  if (/docs\.google\.com\/presentation|\.pptx?($|\?)|canva\.com/.test(value)) return "SLIDES";
  if (/docs\.google\.com\/document|\.pdf($|\?)|\.docx?($|\?)|drive\.google\.com/.test(value)) return "DOCUMENT";
  return "LINK";
};

export const formatDate = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "—";

export const formatDateTime = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

/** "Due in 3 days", "Due today", "4 days overdue". */
export const dueLabel = (daysLeft: number) => {
  if (daysLeft > 1) return `Due in ${daysLeft} days`;
  if (daysLeft === 1) return "Due tomorrow";
  if (daysLeft === 0) return "Due today";
  if (daysLeft === -1) return "1 day overdue";
  return `${-daysLeft} days overdue`;
};

export const minutesLabel = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;

/** "YYYY-MM-DD" for date inputs. */
export const toDateInput = (value: string | null | undefined) => (value ? value.slice(0, 10) : "");

export const apiErrorMessage = (error: unknown, fallback = "Something went wrong. Please try again.") => {
  if (isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (error.response?.status === 503) return "File storage isn't available right now. Use a link instead, or try later.";
    return data?.message ?? fallback;
  }
  return fallback;
};
