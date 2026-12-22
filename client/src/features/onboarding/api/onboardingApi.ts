import { api, UPLOAD_TIMEOUT_MS } from "@/lib";
import type {
  ApiEnvelope,
  AssignmentFilter,
  OnboardingAssignmentsData,
  OnboardingCandidate,
  OnboardingChecklist,
  OnboardingMaterialResponse,
  OnboardingMaterialsResponse,
  StartOnboardingResult,
} from "../types/onboarding.types";

// ---- Library ---------------------------------------------------------------

export const getOnboardingMaterials = async (includeArchived = false): Promise<OnboardingMaterialsResponse> => {
  const response = await api.get<OnboardingMaterialsResponse>("/api/onboarding/materials", {
    params: includeArchived ? { includeArchived: "true" } : undefined,
  });
  return response.data;
};

export const createOnboardingMaterial = async (formData: FormData): Promise<OnboardingMaterialResponse> => {
  const response = await api.post<OnboardingMaterialResponse>("/api/onboarding/materials", formData, {
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data;
};

export const updateOnboardingMaterial = async (id: string, formData: FormData): Promise<OnboardingMaterialResponse> => {
  const response = await api.patch<OnboardingMaterialResponse>(`/api/onboarding/materials/${id}`, formData, {
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data;
};

export const reorderOnboardingMaterials = async (ids: string[]) => {
  const response = await api.patch<ApiEnvelope<null>>("/api/onboarding/materials/reorder", { ids });
  return response.data;
};

export const deleteOnboardingMaterial = async (id: string) => {
  const response = await api.delete<ApiEnvelope<{ archived: boolean; usedBy: number }>>(
    `/api/onboarding/materials/${id}`
  );
  return response.data;
};

export const getOnboardingConfig = async (): Promise<{ fileUploads: boolean }> => {
  const response = await api.get<ApiEnvelope<{ fileUploads: boolean }>>("/api/onboarding/config");
  return response.data.data;
};

// ---- My onboarding ---------------------------------------------------------

export const getMyOnboarding = async (): Promise<OnboardingChecklist | null> => {
  const response = await api.get<ApiEnvelope<OnboardingChecklist | null>>("/api/onboarding/me");
  return response.data.data;
};

export const markMaterialOpened = async (materialId: string) => {
  await api.post(`/api/onboarding/me/materials/${materialId}/open`);
};

export const markMaterialComplete = async (materialId: string): Promise<OnboardingChecklist> => {
  const response = await api.post<ApiEnvelope<OnboardingChecklist>>(`/api/onboarding/me/materials/${materialId}/complete`);
  return response.data.data;
};

export const undoMaterialComplete = async (materialId: string): Promise<OnboardingChecklist> => {
  const response = await api.delete<ApiEnvelope<OnboardingChecklist>>(`/api/onboarding/me/materials/${materialId}/complete`);
  return response.data.data;
};

export const acknowledgeMaterial = async (materialId: string, fullName: string): Promise<OnboardingChecklist> => {
  const response = await api.post<ApiEnvelope<OnboardingChecklist>>(
    `/api/onboarding/me/materials/${materialId}/acknowledge`,
    { fullName, agree: true }
  );
  return response.data.data;
};

// ---- Team progress ---------------------------------------------------------

export const getOnboardingAssignments = async (params: { status: AssignmentFilter; search?: string }) => {
  const response = await api.get<ApiEnvelope<OnboardingAssignmentsData>>("/api/onboarding/assignments", {
    params: { status: params.status, ...(params.search ? { search: params.search } : {}) },
  });
  return response.data.data;
};

/** null when the person is not onboarding. */
export const getEmployeeOnboarding = async (employeeId: string): Promise<OnboardingChecklist | null> => {
  const response = await api.get<ApiEnvelope<OnboardingChecklist | null>>(`/api/onboarding/assignments/${employeeId}`);
  return response.data.data;
};

export const getOnboardingCandidates = async (search?: string): Promise<OnboardingCandidate[]> => {
  const response = await api.get<ApiEnvelope<OnboardingCandidate[]>>("/api/onboarding/candidates", {
    params: search ? { search } : undefined,
  });
  return response.data.data;
};

export const startOnboarding = async (payload: { employeeIds: string[]; startDate?: string; dueDate?: string }) => {
  const response = await api.post<ApiEnvelope<StartOnboardingResult>>("/api/onboarding/assignments", payload);
  return response.data;
};

export const updateOnboardingDueDate = async (employeeId: string, dueDate: string) => {
  const response = await api.patch<ApiEnvelope<OnboardingChecklist>>(`/api/onboarding/assignments/${employeeId}`, {
    dueDate,
  });
  return response.data;
};

export const removeOnboarding = async (employeeId: string) => {
  const response = await api.delete<ApiEnvelope<null>>(`/api/onboarding/assignments/${employeeId}`);
  return response.data;
};
