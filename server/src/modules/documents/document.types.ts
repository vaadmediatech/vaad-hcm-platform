import { DocumentCategory, DocumentStatus } from "@prisma/client";

export interface CreateDocumentTypeDto {
    name: string;
    category: DocumentCategory;
    description?: string;
    isRequired?: boolean;
    hasExpiry?: boolean;
    allowedExtensions?: string[];
    maxSizeMb?: number;
    isActive?: boolean;
}

export interface UpdateDocumentTypeDto {
    name?: string;
    category?: DocumentCategory;
    description?: string | null;
    isRequired?: boolean;
    hasExpiry?: boolean;
    allowedExtensions?: string[];
    maxSizeMb?: number;
    isActive?: boolean;
}

export interface UploadDocumentDto {
    employeeId: string;
    documentTypeId: string;
    file: Express.Multer.File;
    uploadedBy: string;
    uploadedByRole: string;
    /** Calendar date (UTC midnight). Required when the type has an expiry. */
    expiryDate?: Date;
    notes?: string;
}

export interface GetEmployeeDocumentsInput {
    status?: DocumentStatus;
    employee_id?: string;
    search?: string;
    document_type_id?: string;
    expiry?: "expiring" | "expired";
    page?: number;
    limit?: number;
}

export interface EmployeeDocumentFilters {
    search?: string;
    status?: DocumentStatus;
    document_type_id?: string;
}

export interface GetDocumentTypesInput {
    search?: string;
    requirement?: "required" | "optional";
    status?: "active" | "inactive";
}
