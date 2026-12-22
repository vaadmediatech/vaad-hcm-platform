import {
  Building2,
  CalendarDays,
  Clock,
  FileText,
  GraduationCap,
  Info,
  ShieldCheck,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { NotificationType } from "../types/notifications.types";

interface NotificationTypeMeta {
  label: string;
  icon: LucideIcon;
  /** Classes for the icon tile; the icon and label carry the meaning, not the color. */
  tile: string;
}

export const NOTIFICATION_TYPE_META: Record<NotificationType, NotificationTypeMeta> = {
  LEAVE: { label: "Leave", icon: CalendarDays, tile: "bg-primary-light text-primary" },
  DOCUMENT: { label: "Documents", icon: FileText, tile: "bg-amber-50 text-amber-700" },
  PAYSLIP: { label: "Payroll", icon: Wallet, tile: "bg-emerald-50 text-emerald-700" },
  EMPLOYEE: { label: "People", icon: UserRound, tile: "bg-indigo-50 text-indigo-600" },
  DEPARTMENT: { label: "Departments", icon: Building2, tile: "bg-violet-50 text-violet-600" },
  ONBOARDING: { label: "Onboarding", icon: GraduationCap, tile: "bg-teal-50 text-teal-700" },
  SECURITY: { label: "Security", icon: ShieldCheck, tile: "bg-rose-50 text-rose-700" },
  ATTENDANCE: { label: "Attendance", icon: Clock, tile: "bg-sky-50 text-sky-700" },
  SYSTEM: { label: "System", icon: Info, tile: "bg-slate-100 text-slate-600" },
};

/** Order the categories appear in filters. */
export const NOTIFICATION_TYPES: NotificationType[] = [
  "LEAVE",
  "DOCUMENT",
  "PAYSLIP",
  "EMPLOYEE",
  "DEPARTMENT",
  "ONBOARDING",
  "SECURITY",
  "ATTENDANCE",
  "SYSTEM",
];

export const isNotificationType = (value: string | null): value is NotificationType =>
  value !== null && (NOTIFICATION_TYPES as string[]).includes(value);
