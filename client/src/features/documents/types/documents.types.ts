export type DocumentStatus = "pending" | "approved" | "rejected";
export type ExpiryStatus = "none" | "valid" | "expiring" | "expired";
export type DocumentCategory =
  | "identity"
  | "contract"
  | "compliance"
  | "certificate"
  | "employment"
  | "onboarding"
  | "other";
export type FileExtension = "pdf" | "jpg" | "jpeg" | "png" | "doc" | "docx";

export interface DocumentType {
  id: string;
  name: string;
  description: string | null;
  category: DocumentCategory;
  isRequired: boolean;
  hasExpiry: boolean;
  allowedExtensions: FileExtension[];
  maxSizeMb: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** Admin/HR only. */
  documentCount?: number;
}

export interface DocumentTypePayload {
  name: string;
  category: DocumentCategory;
  description?: string | null;
  isRequired: boolean;
  hasExpiry: boolean;
  allowedExtensions: FileExtension[];
  maxSizeMb: number;
  isActive?: boolean;
}

export interface DocumentPerson {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  job_title: string | null;
  avatar_url: string | null;
}

/** A document as every list returns it. */
export interface EmployeeDocument {
  id: string;
  employeeId: string;
  fileName: string;
  fileSizeMb: number | null;
  status: DocumentStatus;
  /** Upload note, or the rejection reason once rejected. */
  notes: string | null;
  expiryDate: string | null;
  expiry_status: ExpiryStatus;
  /** The newest non-rejected upload for this person and type. */
  is_current: boolean;
  uploadedAt: string;
  verifiedAt: string | null;
  verified_by_name: string | null;
  uploaded_by_name: string | null;
  uploaded_by_self: boolean;
  documentType: {
    id: string;
    name: string;
    category: DocumentCategory;
    hasExpiry: boolean;
    isRequired: boolean;
  };
  employee: DocumentPerson;
}

export interface ExpiringDocument extends EmployeeDocument {
  days_left: number;
}

export interface DocumentDetails extends EmployeeDocument {
  previewUrl: string | null;
  mimeType: string;
  history: {
    id: string;
    fileName: string;
    status: DocumentStatus;
    uploadedAt: string;
    expiryDate: string | null;
  }[];
}

export interface StatusCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface DocumentListResponse {
  success: boolean;
  data: EmployeeDocument[];
  counts: StatusCounts;
  pagination: Pagination;
}

export interface DocumentListFilters {
  status?: DocumentStatus;
  search?: string;
  document_type_id?: string;
  employee_id?: string;
  expiry?: "expiring" | "expired";
  page?: number;
  limit?: number;
}

export interface ComplianceByType {
  id: string;
  name: string;
  complete: number;
  pending: number;
  missing: number;
}

export interface DocumentStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  expiring: number;
  expired: number;
  compliance: {
    activeEmployees: number;
    requiredTypes: number;
    employeesComplete: number;
    missingItems: number;
    byType: ComplianceByType[];
  };
}

export interface MyDocumentStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  required: number;
  complete: number;
  needsAttention: number;
}

export type ChecklistState = "missing" | "pending" | "rejected" | "approved" | "expiring" | "expired";

export interface ChecklistItem {
  documentType: Pick<DocumentType, "id" | "name" | "category" | "hasExpiry" | "allowedExtensions" | "maxSizeMb">;
  state: ChecklistState;
  document: {
    id: string;
    status: DocumentStatus;
    expiryDate: string | null;
    uploadedAt: string;
    notes: string | null;
  } | null;
}

export interface DocumentChecklist {
  items: ChecklistItem[];
  required: number;
  complete: number;
  needsAction: number;
}

export interface UploadDocumentInput {
  /** Leave out to upload for yourself. */
  employeeId?: string;
  documentTypeId: string;
  file: File;
  expiryDate?: string;
  notes?: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiError {
  code?: string;
  message?: string;
}
