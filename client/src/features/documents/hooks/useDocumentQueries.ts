import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getDocument,
  getDocumentStats,
  getDocuments,
  getDocumentTypes,
  getEmployeeChecklist,
  getEmployeeDocuments,
  getExpiredDocuments,
  getExpiringDocuments,
  getMyChecklist,
  getMyDocuments,
  getMyDocumentStats,
  getRecentDocuments,
} from "../api/documents.api";
import type { DocumentListFilters } from "../types/documents.types";

/** Every documents query key starts with "documents", so one invalidation refreshes them all. */
export const documentKeys = {
  all: ["documents"] as const,
  stats: () => ["documents", "stats"] as const,
  recent: () => ["documents", "recent"] as const,
  expiring: () => ["documents", "expiring"] as const,
  expired: () => ["documents", "expired"] as const,
  list: (filters: DocumentListFilters) => ["documents", "list", filters] as const,
  detail: (id: string) => ["documents", "detail", id] as const,
  types: () => ["documents", "types"] as const,
  mine: () => ["documents", "mine"] as const,
  myStats: () => ["documents", "mine", "stats"] as const,
  myChecklist: () => ["documents", "mine", "checklist"] as const,
  employee: (id: string) => ["documents", "employee", id] as const,
  employeeChecklist: (id: string) => ["documents", "employee", id, "checklist"] as const,
};

export const useDocumentStats = () => useQuery({ queryKey: documentKeys.stats(), queryFn: getDocumentStats });
export const useRecentDocuments = () => useQuery({ queryKey: documentKeys.recent(), queryFn: getRecentDocuments });
export const useExpiringDocuments = () => useQuery({ queryKey: documentKeys.expiring(), queryFn: getExpiringDocuments });
export const useExpiredDocuments = () => useQuery({ queryKey: documentKeys.expired(), queryFn: getExpiredDocuments });

export const useDocumentList = (filters: DocumentListFilters) =>
  useQuery({ queryKey: documentKeys.list(filters), queryFn: () => getDocuments(filters), placeholderData: keepPreviousData });

export const useDocument = (id: string | null) =>
  useQuery({
    queryKey: documentKeys.detail(id ?? ""),
    queryFn: () => getDocument(id!),
    enabled: !!id,
    // The preview link lasts 15 minutes.
    staleTime: 5 * 60_000,
  });

export const useDocumentTypes = () =>
  useQuery({ queryKey: documentKeys.types(), queryFn: getDocumentTypes, staleTime: 60_000 });

/** A person's documents and required-documents checklist: yours when employeeId is left out. */
export const usePersonDocuments = (employeeId?: string) =>
  useQuery({
    queryKey: employeeId ? documentKeys.employee(employeeId) : documentKeys.mine(),
    queryFn: () => (employeeId ? getEmployeeDocuments(employeeId) : getMyDocuments()),
  });

export const usePersonChecklist = (employeeId?: string) =>
  useQuery({
    queryKey: employeeId ? documentKeys.employeeChecklist(employeeId) : documentKeys.myChecklist(),
    queryFn: () => (employeeId ? getEmployeeChecklist(employeeId) : getMyChecklist()),
  });

export const useMyDocumentStats = () => useQuery({ queryKey: documentKeys.myStats(), queryFn: getMyDocumentStats });
