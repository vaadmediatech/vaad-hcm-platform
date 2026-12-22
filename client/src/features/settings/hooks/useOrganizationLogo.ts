import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeOrganizationLogo, uploadOrganizationLogo } from "../api/settings.api";

const useRefreshBranding = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["organization-settings"] });
    queryClient.invalidateQueries({ queryKey: ["branding"] });
  };
};

export const useUploadOrganizationLogo = () => {
  const refresh = useRefreshBranding();
  return useMutation({ mutationFn: uploadOrganizationLogo, onSuccess: refresh });
};

export const useRemoveOrganizationLogo = () => {
  const refresh = useRefreshBranding();
  return useMutation({ mutationFn: removeOrganizationLogo, onSuccess: refresh });
};
