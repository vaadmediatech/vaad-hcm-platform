import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMySessions, revokeOtherSessions, revokeSession } from "../api/auth.api";

const sessionsKey = ["auth", "sessions"] as const;

export const useMySessions = () =>
  useQuery({ queryKey: sessionsKey, queryFn: getMySessions, staleTime: 30 * 1000 });

export const useRevokeSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeSession,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: sessionsKey });
      // The device count on Settings → Security.
      void queryClient.invalidateQueries({ queryKey: ["settings", "security"] });
    },
  });
};

export const useRevokeOtherSessions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeOtherSessions,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: sessionsKey });
      // The device count on Settings → Security.
      void queryClient.invalidateQueries({ queryKey: ["settings", "security"] });
    },
  });
};

/** After a password change other devices are signed out: refresh the list. */
export const useRefreshSessions = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: sessionsKey });
};
