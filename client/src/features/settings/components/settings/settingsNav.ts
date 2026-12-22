import type { User } from "@/features/auth/types/auth.types";
import { Bell, Building2, LockKeyhole, Plug, UserRound, type LucideIcon } from "lucide-react";

export interface SettingsNavLink {
  to: string;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Who sees the page; everyone when left out. */
  roles?: User["role"][];
}

export const settingsNavGroups: { label: string; items: SettingsNavLink[] }[] = [
  {
    label: "Your account",
    items: [
      { to: "/settings", label: "Profile", description: "Photo and personal details", icon: UserRound },
      { to: "/settings/notifications", label: "Notifications", description: "What you hear about, and how", icon: Bell },
      { to: "/settings/security", label: "Security", description: "Password and signed-in devices", icon: LockKeyhole },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/settings/organization", label: "Organization", description: "Company profile and branding", icon: Building2 },
      {
        to: "/settings/integrations",
        label: "Integrations",
        description: "Email, storage and connected apps",
        icon: Plug,
        roles: ["admin", "hr"],
      },
    ],
  },
];
