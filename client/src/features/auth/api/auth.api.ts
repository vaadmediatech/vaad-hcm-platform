import { api } from "@/lib/axios.api";
import type {
  AuthSession,
  ChangePasswordPayload,
  ChangePasswordResponse,
  LoginPayload,
  LoginResponse,
  ResetLinkInfo,
  ResetPasswordPayload,
} from "@/features/auth/types/auth.types";

export const login = async (data: LoginPayload): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>("/api/auth/login", data);
  return response.data;
};

/**
 * Ends this device's session on the server. Kept short: signing out must never
 * hang on a slow network, so the caller clears the local session either way.
 */
export const logout = async (token: string) => {
  await api.post("/api/auth/logout", null, {
    timeout: 5000,
    headers: { Authorization: `Bearer ${token}` },
  });
};

export const changePassword = async (data: ChangePasswordPayload): Promise<ChangePasswordResponse> => {
  const response = await api.post<ChangePasswordResponse>("/api/auth/change-password", data);
  return response.data;
};

export const requestPasswordReset = async (email: string) => {
  const response = await api.post<{ message: string }>("/api/auth/forgot-password", { email });
  return response.data;
};

export const verifyResetLink = async (token: string) => {
  const response = await api.post<{ data: ResetLinkInfo }>("/api/auth/reset-password/verify", { token });
  return response.data.data;
};

export const resetPassword = async (data: ResetPasswordPayload) => {
  const response = await api.post<{ message: string; data: { email: string } }>(
    "/api/auth/reset-password",
    data
  );
  return response.data;
};

export const getMySessions = async () => {
  const response = await api.get<{ data: AuthSession[] }>("/api/auth/sessions");
  return response.data.data;
};

export const revokeSession = async (id: string) => {
  await api.delete(`/api/auth/sessions/${id}`);
};

export const revokeOtherSessions = async () => {
  const response = await api.post<{ data: { signedOut: number } }>("/api/auth/sessions/revoke-others");
  return response.data.data;
};
