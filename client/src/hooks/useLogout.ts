import { logout as logoutRequest } from "@/features/auth/api/auth.api";
import { useAuthStore } from "@/store/auth.store";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Signs out: ends the session on the server, then clears the local session and
 * cached data and returns to the login page, which confirms the sign-out.
 * The local sign-out happens even if the server can't be reached.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useCallback(async () => {
    const { token, logout } = useAuthStore.getState();

    if (token) {
      try {
        await logoutRequest(token);
      } catch {
        // Offline or already ended: the token is dropped below either way.
      }
    }

    logout("signed-out");
    queryClient.clear();
    navigate("/login", { replace: true });
  }, [navigate, queryClient]);
}
