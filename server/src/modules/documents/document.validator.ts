import { z } from "zod";
import { DocumentStatus } from "@prisma/client";

const CATEGORIES = ["identity", "contract", "compliance", "certificate", "employment", "onboarding", "other"] as const;
const EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "doc", "docx"] as const;

/** Uploads are capped at 90 MB by multer, so a type can't allow more. */
const MAX_FILE_MB = 90;

const documentTypeFields = {
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(150, "Keep the name under 150 characters"),
    category: z.enum(CATEGORIES, "Choose a category"),
    description: z.string().trim().max(500, "Keep the description under 500 characters"),
    isRequired: z.boolean(),
    hasExpiry: z.boolean(),
    allowedExtensions: z.array(z.enum(EXTENSIONS)).min(1, "Allow at least one file type"),
    maxSizeMb: z.number().int().min(1, "At least 1 MB").max(MAX_FILE_MB, `${MAX_FILE_MB} MB at most`),
    isActive: z.boolean(),
};

export const createDocumentTypeSchema = z.object({
    ...documentTypeFields,
    description: documentTypeFields.description.optional(),
    isRequired: documentTypeFields.isRequired.optional(),
    hasExpiry: documentTypeFields.hasExpiry.optional(),
    allowedExtensions: documentTypeFields.allowedExtensions.optional(),
    maxSizeMb: documentTypeFields.maxSizeMb.optional(),
    isActive: documentTypeFields.isActive.optional(),
});

export const updateDocumentTypeSchema = z
    .object({ ...documentTypeFields, description: documentTypeFields.description.nullable() })
    .partial()
    .refine((data) => Object.keys(data).length > 0, "Provide at least one field to update.");

export const documentTypeIdSchema = z.object({ id: z.uuid("Invalid document type ID") });

export const updateDocumentTypeStatusSchema = z.object({
    isActive: z.boolean({ error: "isActive must be a boolean" }),
});

export const getDocumentTypesQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    requirement: z.enum(["required", "optional"]).optional(),
    status: z.enum(["active", "inactive"]).optional(),
});

export const getEmployeeDocumentsQuerySchema = z.object({
    status: z.enum(DocumentStatus).optional(),
    employee_id: z.uuid().optional(),
    search: z.string().trim().max(100).optional(),
    document_type_id: z.uuid().optional(),
    expiry: z.enum(["expiring", "expired"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});

/** Accepts "2027-01-31" (or a full ISO date-time, of which only the date is kept). */
const calendarDate = z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}/, "Use a date like 2027-01-31")
    .transform((value) => new Date(`${value.slice(0, 10)}T00:00:00.000Z`))
    .refine((date) => !Number.isNaN(date.getTime()), "That isn't a valid date");

/** Multipart form fields: everything arrives as text; "" means not given. */
const emptyToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

export const uploadDocumentSchema = z.object({
    documentTypeId: z.uuid({ message: "Choose a document type" }),
    expiry_date: z.preprocess(emptyToUndefined, calendarDate.optional()),
    notes: z.preprocess(emptyToUndefined, z.string().trim().max(500, "Keep notes under 500 characters").optional()),
});

export const employeeIdSchema = z.object({
    employeeId: z.uuid("Invalid employee ID"),
});

export const documentIdSchema = z.object({
    documentId: z.uuid("Invalid document ID"),
});

export const verifyDocumentSchema = z.object({
    status: z.enum(["approved", "rejected"]),
    notes: z.string().trim().max(500, "Keep the note under 500 characters").optional(),
});

export const employeeDocumentFiltersSchema = z.object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(DocumentStatus).optional(),
    document_type_id: z.uuid().optional(),
});
