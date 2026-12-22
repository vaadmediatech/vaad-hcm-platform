import type { AxiosError } from "axios";
import { api } from "./axios.api";
import { queryClient } from "./query-client";
import { useAuthStore, type SessionNotice } from "@/store/auth.store";

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;

  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/* Endpoints that answer 401 as part of their normal flow, not because the session ended. */
const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/logout", "/auth/forgot-password", "/auth/reset-password"];

const noticeFor = (code: string | undefined): SessionNotice => {
  switch (code) {
    case "SESSION_REVOKED":
      return "revoked";
    case "SESSION_PASSWORD_CHANGED":
      return "password-changed";
    case "AUTH_ACCOUNT_DISABLED":
      return "disabled";
    default:
      return "expired";
  }
};

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ code?: string }>) => {
    const url = error.config?.url ?? "";
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => url.includes(path));

    if (error.response?.status === 401 && !isPublicAuthRequest) {
      const { token, logout } = useAuthStore.getState();

      // Several requests can fail together; end the session once.
      if (token) {
        // No full page reload: ProtectedRoute sees the empty session and moves to
        // /login (remembering the page), where the notice explains what happened.
        logout(noticeFor(error.response.data?.code));
        queryClient.clear();
      }
    }

    return Promise.reject(error);
  }
);
