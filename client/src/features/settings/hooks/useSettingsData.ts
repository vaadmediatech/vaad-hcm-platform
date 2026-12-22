import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import {
  getIntegrationStatus,
  getNotificationPreferences,
  getSecurityOverview,
  removeMyProfileAvatar,
  saveNotificationPreferences,
  sendTestEmail,
} from "../api/settings.api";

export const settingsKeys = {
  notifications: ["settings", "notifications"] as const,
  security: ["settings", "security"] as const,
  integrations: ["settings", "integrations"] as const,
};

export const useNotificationPreferences = () =>
  useQuery({ queryKey: settingsKeys.notifications, queryFn: getNotificationPreferences });

export const useSaveNotificationPreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveNotificationPreferences,
    onSuccess: (data) => queryClient.setQueryData(settingsKeys.notifications, data),
  });
};

export const useSecurityOverview = () =>
  useQuery({ queryKey: settingsKeys.security, queryFn: getSecurityOverview });

export const useIntegrationStatus = (enabled = true) =>
  useQuery({ queryKey: settingsKeys.integrations, queryFn: getIntegrationStatus, enabled });

export const useSendTestEmail = () => useMutation({ mutationFn: sendTestEmail });

export const useRemoveMyProfileAvatar = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeMyProfileAvatar,
    onSuccess: () => {
      const { user, setUser } = useAuthStore.getState();
      if (user) setUser({ ...user, avatar_url: null });
      return queryClient.invalidateQueries({ queryKey: ["my-profile", user?.id] });
    },
  });
};
