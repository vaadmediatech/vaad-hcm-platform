import { api, UPLOAD_TIMEOUT_MS } from "@/lib";
import type {
  ApiEnvelope,
  DocumentChecklist,
  DocumentDetails,
  DocumentListFilters,
  DocumentListResponse,
  DocumentStats,
  DocumentStatus,
  DocumentType,
  DocumentTypePayload,
  EmployeeDocument,
  ExpiringDocument,
  MyDocumentStats,
  UploadDocumentInput,
} from "../types/documents.types";

const data = async <T>(request: Promise<{ data: ApiEnvelope<T> }>) => (await request).data.data;

/* Overview (admin/HR) */
export const getDocumentStats = () => data<DocumentStats>(api.get("/api/documents/stats"));
export const getRecentDocuments = () => data<EmployeeDocument[]>(api.get("/api/documents/recent"));
export const getExpiringDocuments = () => data<ExpiringDocument[]>(api.get("/api/documents/expiring"));
export const getExpiredDocuments = () => data<ExpiringDocument[]>(api.get("/api/documents/expired"));

/* Library (admin/HR) */
export const getDocuments = async (filters: DocumentListFilters) =>
  (await api.get<DocumentListResponse>("/api/documents", { params: filters })).data;

/* One document */
export const getDocument = (id: string) => data<DocumentDetails>(api.get(`/api/documents/${id}`));

export const getDownloadUrl = async (id: string) =>
  (await data<{ url: string; expires_in: number }>(api.get(`/api/documents/download/${id}`))).url;

export const verifyDocument = (id: string, status: Exclude<DocumentStatus, "pending">, notes?: string) =>
  data<EmployeeDocument>(api.patch(`/api/documents/verify/${id}`, { status, notes }));

export const deleteDocument = (id: string) => data<{ id: string }>(api.delete(`/api/documents/${id}`));

export const uploadDocument = ({ employeeId, documentTypeId, file, expiryDate, notes }: UploadDocumentInput) => {
  const form = new FormData();
  form.append("file", file);
  form.append("documentTypeId", documentTypeId);
  if (expiryDate) form.append("expiry_date", expiryDate);
  if (notes?.trim()) form.append("notes", notes.trim());

  const url = employeeId ? `/api/documents/employee/${employeeId}` : "/api/documents/me";
  return data<EmployeeDocument>(api.post(url, form, { timeout: UPLOAD_TIMEOUT_MS }));
};

/* Own and per-person */
export const getMyDocuments = () => data<EmployeeDocument[]>(api.get("/api/documents/my"));
export const getMyDocumentStats = () => data<MyDocumentStats>(api.get("/api/documents/my/stats"));
export const getMyChecklist = () => data<DocumentChecklist>(api.get("/api/documents/my/checklist"));
export const getEmployeeDocuments = (employeeId: string) =>
  data<EmployeeDocument[]>(api.get(`/api/documents/employee/${employeeId}`));
export const getEmployeeChecklist = (employeeId: string) =>
  data<DocumentChecklist>(api.get(`/api/documents/employee/${employeeId}/checklist`));

/* Document types */
export const getDocumentTypes = () => data<DocumentType[]>(api.get("/api/documents/types"));
export const createDocumentType = (payload: DocumentTypePayload) =>
  data<DocumentType>(api.post("/api/documents", payload));
export const updateDocumentType = (id: string, payload: Partial<DocumentTypePayload>) =>
  data<DocumentType>(api.patch(`/api/documents/types/${id}`, payload));
export const setDocumentTypeActive = (id: string, isActive: boolean) =>
  data<DocumentType>(api.patch(`/api/documents/types/${id}/status`, { isActive }));
export const deleteDocumentType = (id: string) =>
  data<{ id: string; name: string }>(api.delete(`/api/documents/types/${id}`));
