export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "admin" | "hr" | "manager" | "employee";
  avatar_url?: string | null;
  employee_code?: string;
}

export interface LoginResponse {
  status: string;
  success: string;
  data: {
    user: User;
    token: string;
  };
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ChangePasswordResponse {
  status: number;
  code: string;
  message: string;
  /** How many other devices were signed out by the change. */
  detail: { signedOutSessions?: number } | null;
}

export interface ApiErrorResponse {
  status: number;
  code: string;
  message: string;
  detail: unknown;
}
export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface ResetLinkInfo {
  firstName: string;
  /** Partly hidden, e.g. "ja•••@example.com". */
  email: string;
  expiresAt: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
  confirm_password: string;
}

/** One signed-in device, from Settings → Security. */
export interface AuthSession {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  ipAddress: string | null;
  browser: string;
  os: string;
  mobile?: boolean;
  remember: boolean;
  current: boolean;
}
