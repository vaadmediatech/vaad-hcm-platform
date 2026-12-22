import { useMutation, useQuery } from "@tanstack/react-query";
import { requestPasswordReset, resetPassword, verifyResetLink } from "../api/auth.api";

export const useRequestPasswordReset = () =>
  useMutation({ mutationFn: (email: string) => requestPasswordReset(email) });

/** Checks a reset link once; an invalid or expired link is an answer, not a retryable error. */
export const useResetLink = (token: string | null) =>
  useQuery({
    queryKey: ["auth", "reset-link", token],
    queryFn: () => verifyResetLink(token!),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });

export const useResetPassword = () => useMutation({ mutationFn: resetPassword });
