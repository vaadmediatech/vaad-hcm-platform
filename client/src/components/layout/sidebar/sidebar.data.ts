import {
  Building2,
  CalendarDays,
  FileUser,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  Receipt,
  Settings,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { User as AuthUser } from "@/features/auth/types/auth.types";

export type Role = AuthUser["role"];

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

export interface NavSection {
  /** Section heading. Omit for the top, unlabelled group. */
  label?: string;
  items: NavItem[];
}

/*
 * Navigation per role. Every href must match a route in routes/AppRoutes.tsx
 * that allows the same role — this only controls what is shown; the routes
 * and the API enforce access.
 */
export const sidebarNavigation: Record<Role, NavSection[]> = {
  admin: [
    {
      items: [{ title: "Dashboard", icon: LayoutDashboard, href: "/admin/dashboard" }],
    },
    {
      label: "Workforce",
      items: [
        { title: "Employees", icon: Users, href: "/employees" },
        { title: "Departments", icon: Building2, href: "/departments" },
        { title: "Onboarding", icon: GraduationCap, href: "/onboarding" },
      ],
    },
    {
      label: "Time & Pay",
      items: [
        { title: "Leave Management", icon: CalendarDays, href: "/leave" },
        { title: "Payroll", icon: Wallet, href: "/payroll" },
      ],
    },
    {
      label: "Records",
      items: [
        { title: "Documents", icon: FolderOpen, href: "/documents" },
        { title: "My Documents", icon: FileUser, href: "/my-documents" },
        { title: "My Payslips", icon: Receipt, href: "/my-payslips" },
      ],
    },
    {
      label: "Account",
      items: [{ title: "Settings", icon: Settings, href: "/settings" }],
    },
  ],

  hr: [
    {
      items: [{ title: "Dashboard", icon: LayoutDashboard, href: "/hr/dashboard" }],
    },
    {
      label: "Workforce",
      items: [
        { title: "Employees", icon: Users, href: "/employees" },
        { title: "Departments", icon: Building2, href: "/departments" },
        { title: "Onboarding", icon: GraduationCap, href: "/onboarding" },
      ],
    },
    {
      label: "Time & Pay",
      items: [
        { title: "Leave Management", icon: CalendarDays, href: "/leave" },
        { title: "Payroll", icon: Wallet, href: "/payroll" },
      ],
    },
    {
      label: "Records",
      items: [
        { title: "Documents", icon: FolderOpen, href: "/documents" },
        { title: "My Documents", icon: FileUser, href: "/my-documents" },
        { title: "My Payslips", icon: Receipt, href: "/my-payslips" },
      ],
    },
    {
      label: "Account",
      items: [
        { title: "My Profile", icon: User, href: "/profile" },
        { title: "Settings", icon: Settings, href: "/settings" },
      ],
    },
  ],

  manager: [
    {
      items: [{ title: "Dashboard", icon: LayoutDashboard, href: "/manager/dashboard" }],
    },
    {
      label: "My Team",
      items: [
        { title: "Team Members", icon: Users, href: "/employees" },
        { title: "Team Leave", icon: CalendarDays, href: "/leave" },
        { title: "Onboarding", icon: GraduationCap, href: "/onboarding" },
      ],
    },
    {
      label: "Account",
      items: [
        { title: "My Documents", icon: FolderOpen, href: "/my-documents" },
        { title: "My Payslips", icon: Receipt, href: "/my-payslips" },
        { title: "My Profile", icon: User, href: "/profile" },
        { title: "Settings", icon: Settings, href: "/settings" },
      ],
    },
  ],

  employee: [
    {
      items: [{ title: "Dashboard", icon: LayoutDashboard, href: "/employee/dashboard" }],
    },
    {
      label: "Self Service",
      items: [
        { title: "My Leave", icon: CalendarDays, href: "/my-leave" },
        { title: "My Documents", icon: FolderOpen, href: "/my-documents" },
        { title: "My Payslips", icon: Receipt, href: "/my-payslips" },
        { title: "My Onboarding", icon: GraduationCap, href: "/onboarding" },
      ],
    },
    {
      label: "Account",
      items: [
        { title: "My Profile", icon: User, href: "/profile" },
        { title: "Settings", icon: Settings, href: "/settings" },
      ],
    },
  ],
};

export const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  hr: "HR",
  manager: "Manager",
  employee: "Employee",
};

/** DOM id of the sidebar, referenced by the mobile menu button. */
export const SIDEBAR_ID = "app-sidebar";
