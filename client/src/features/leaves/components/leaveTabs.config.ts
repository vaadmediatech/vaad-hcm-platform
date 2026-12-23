import { CalendarHeart, FileText, LayoutDashboard, ScrollText, Wallet } from "lucide-react";

export type LeaveTabId = "overview" | "requests" | "balances" | "types" | "my-leave";

/* Leave page tabs and who sees each one (the server enforces access separately). */
export const LEAVE_TABS: { id: LeaveTabId; label: string; icon: typeof LayoutDashboard; roles: string[] }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, roles: ["admin", "hr", "manager"] },
  { id: "requests", label: "Requests", icon: FileText, roles: ["admin", "hr", "manager"] },
  { id: "balances", label: "Balances", icon: Wallet, roles: ["admin", "hr", "manager"] },
  { id: "types", label: "Leave types", icon: ScrollText, roles: ["admin", "hr"] },
  { id: "my-leave", label: "My leave", icon: CalendarHeart, roles: ["admin", "hr", "manager", "employee"] },
];

export const visibleLeaveTabs = (role: string | undefined) =>
  LEAVE_TABS.filter((tab) => role && tab.roles.includes(role));
