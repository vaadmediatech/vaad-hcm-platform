import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  acknowledgeMaterial,
  createOnboardingMaterial,
  deleteOnboardingMaterial,
  getEmployeeOnboarding,
  getMyOnboarding,
  getOnboardingConfig,
  getOnboardingAssignments,
  getOnboardingCandidates,
  getOnboardingMaterials,
  markMaterialComplete,
  markMaterialOpened,
  removeOnboarding,
  reorderOnboardingMaterials,
  startOnboarding,
  undoMaterialComplete,
  updateOnboardingDueDate,
  updateOnboardingMaterial,
} from "../api/onboardingApi";
import type { AssignmentFilter, OnboardingChecklist } from "../types/onboarding.types";

/** Everything onboarding lives under this key, so one invalidation refreshes it all. */
export const onboardingKeys = {
  all: ["onboarding"] as const,
  materials: (includeArchived: boolean) => ["onboarding", "materials", includeArchived] as const,
  mine: ["onboarding", "me"] as const,
  assignments: (status: AssignmentFilter, search: string) => ["onboarding", "assignments", status, search] as const,
  employee: (employeeId: string) => ["onboarding", "employee", employeeId] as const,
  candidates: (search: string) => ["onboarding", "candidates", search] as const,
};

const useInvalidateOnboarding = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: onboardingKeys.all });
};

// ---- Library ---------------------------------------------------------------

export const useOnboardingMaterials = (includeArchived = false) =>
  useQuery({
    queryKey: onboardingKeys.materials(includeArchived),
    queryFn: () => getOnboardingMaterials(includeArchived),
    select: (response) => response.data,
  });

export const useSaveOnboardingMaterial = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({
    mutationFn: ({ id, formData }: { id?: string; formData: FormData }) =>
      id ? updateOnboardingMaterial(id, formData) : createOnboardingMaterial(formData),
    onSuccess: invalidate,
  });
};

export const useDeleteOnboardingMaterial = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({ mutationFn: deleteOnboardingMaterial, onSuccess: invalidate });
};

export const useReorderOnboardingMaterials = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({ mutationFn: reorderOnboardingMaterials, onSettled: invalidate });
};

/** Whether file uploads work on this server (cloud storage configured). */
export const useOnboardingConfig = () =>
  useQuery({ queryKey: ["onboarding", "config"], queryFn: getOnboardingConfig, staleTime: 5 * 60 * 1000 });

// ---- My onboarding ---------------------------------------------------------

export const useMyOnboarding = () =>
  useQuery({ queryKey: onboardingKeys.mine, queryFn: getMyOnboarding });

/** Actions on the signed-in employee's checklist; each returns the updated checklist. */
export const useOnboardingActions = () => {
  const queryClient = useQueryClient();
  const apply = (checklist: OnboardingChecklist) => {
    queryClient.setQueryData(onboardingKeys.mine, checklist);
    queryClient.invalidateQueries({ queryKey: ["onboarding", "assignments"] });
  };

  const open = useMutation({
    mutationFn: markMaterialOpened,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: onboardingKeys.mine }),
  });
  const complete = useMutation({ mutationFn: markMaterialComplete, onSuccess: apply });
  const undo = useMutation({ mutationFn: undoMaterialComplete, onSuccess: apply });
  const acknowledge = useMutation({
    mutationFn: ({ materialId, fullName }: { materialId: string; fullName: string }) =>
      acknowledgeMaterial(materialId, fullName),
    onSuccess: apply,
  });

  return { open, complete, undo, acknowledge };
};

// ---- Team progress ---------------------------------------------------------

export const useOnboardingAssignments = (status: AssignmentFilter, search: string, enabled = true) =>
  useQuery({
    queryKey: onboardingKeys.assignments(status, search),
    queryFn: () => getOnboardingAssignments({ status, search }),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useEmployeeOnboarding = (employeeId: string | null | undefined) =>
  useQuery({
    queryKey: onboardingKeys.employee(employeeId ?? ""),
    queryFn: () => getEmployeeOnboarding(employeeId!),
    enabled: !!employeeId,
    retry: (count, error) => (error as { response?: { status?: number } })?.response?.status !== 403 && count < 2,
  });

export const useOnboardingCandidates = (search: string, enabled: boolean) =>
  useQuery({
    queryKey: onboardingKeys.candidates(search),
    queryFn: () => getOnboardingCandidates(search || undefined),
    enabled,
    placeholderData: keepPreviousData,
  });

export const useStartOnboarding = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({ mutationFn: startOnboarding, onSuccess: invalidate });
};

export const useUpdateOnboardingDueDate = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({
    mutationFn: ({ employeeId, dueDate }: { employeeId: string; dueDate: string }) =>
      updateOnboardingDueDate(employeeId, dueDate),
    onSuccess: invalidate,
  });
};

export const useRemoveOnboarding = () => {
  const invalidate = useInvalidateOnboarding();
  return useMutation({ mutationFn: removeOnboarding, onSuccess: invalidate });
};
