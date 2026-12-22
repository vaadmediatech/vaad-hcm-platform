import type { SessionNotice } from "@/store/auth.store";

/** What the login page says after a session ends. */
export const sessionNotices: Record<
  SessionNotice,
  { tone: "success" | "info" | "warning"; title: string; body: string }
> = {
  "signed-out": {
    tone: "success",
    title: "You've signed out",
    body: "Your session on this device has ended. See you next time.",
  },
  expired: {
    tone: "info",
    title: "Your session has expired",
    body: "For your security, please sign in again to continue.",
  },
  revoked: {
    tone: "warning",
    title: "You were signed out",
    body: "This device was signed out from another session. Sign in again to continue.",
  },
  "password-changed": {
    tone: "warning",
    title: "Your password was changed",
    body: "Sign in with your new password. If you didn't change it, reset it now.",
  },
  disabled: {
    tone: "warning",
    title: "Your account is inactive",
    body: "Contact your administrator if you think this is a mistake.",
  },
};
