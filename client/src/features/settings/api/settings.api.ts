import { api, UPLOAD_TIMEOUT_MS } from "@/lib";
import type { Branding, IntegrationStatus, NotificationPreference, OrganizationResponse, SecurityOverview, UpdateMyProfilePayload, UpdateMyProfileResponse, UpdateOrganizationPayload, UpdateOrganizationResponse } from "../types/settings.types";

export const updateMyProfile = async (data: UpdateMyProfilePayload): Promise<UpdateMyProfileResponse> => {
  const response = await api.patch<UpdateMyProfileResponse>(
    "/api/settings/profile",
    data
  );

  return response.data;
};



export const getOrganization = async (): Promise<OrganizationResponse> => {
  const response = await api.get<OrganizationResponse>("/api/settings/organization");

  return response.data;
};

export const updateOrganization = async (
  data: UpdateOrganizationPayload
): Promise<UpdateOrganizationResponse> => {

  const response = await api.patch<UpdateOrganizationResponse>(
    "/api/settings/organization", data
  );

  return response.data;
};


export const updateMyProfileAvatar = async (file: File): Promise<UpdateMyProfileResponse> => {

  const formData = new FormData();

  formData.append("avatar", file);

  const response = await api.patch<UpdateMyProfileResponse>(
    "/api/settings/profile/avatar",
    formData,
    { timeout: UPLOAD_TIMEOUT_MS }
  );

  return response.data;
};
export const uploadOrganizationLogo = async (file: File): Promise<UpdateOrganizationResponse> => {
  const formData = new FormData();
  formData.append("logo", file);

  const response = await api.patch<UpdateOrganizationResponse>("/api/settings/organization/logo", formData, {
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data;
};

export const removeOrganizationLogo = async (): Promise<UpdateOrganizationResponse> => {
  const response = await api.delete<UpdateOrganizationResponse>("/api/settings/organization/logo");
  return response.data;
};

/** Public: company name and logo (works before sign-in, for the login page). */
export const getBranding = async (): Promise<Branding> => {
  const response = await api.get<{ success: boolean; data: Branding }>("/api/settings/branding");
  return response.data.data;
};

export const removeMyProfileAvatar = async () => {
  await api.delete("/api/settings/profile/avatar");
};

export const getNotificationPreferences = async () => {
  const response = await api.get<{ data: NotificationPreference[] }>("/api/settings/notifications");
  return response.data.data;
};

export const saveNotificationPreferences = async (
  preferences: Pick<NotificationPreference, "type" | "inApp" | "email">[]
) => {
  const response = await api.put<{ data: NotificationPreference[] }>("/api/settings/notifications", { preferences });
  return response.data.data;
};

export const getSecurityOverview = async () => {
  const response = await api.get<{ data: SecurityOverview }>("/api/settings/security");
  return response.data.data;
};

export const getIntegrationStatus = async () => {
  const response = await api.get<{ data: IntegrationStatus }>("/api/settings/integrations");
  return response.data.data;
};

export const sendTestEmail = async () => {
  const response = await api.post<{ message: string; data: { sentTo: string } }>(
    "/api/settings/integrations/email/test",
    null,
    { timeout: 30000 }
  );
  return response.data;
};
