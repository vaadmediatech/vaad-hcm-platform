import { Request, Response } from "express";
import { AppError } from "../../errors/appError.ts";
import {
    createDocumentType,
    deleteDocumentType,
    deleteEmployeeDocument,
    getAllEmployeeDocuments,
    getDocumentById,
    getDocumentChecklist,
    getDocumentDownloadUrl,
    getDocumentsStats,
    getDocumentTypes,
    getEmployeeDocumentChecklist,
    getEmployeeDocuments,
    getExpiredDocuments,
    getExpiringDocuments,
    getMyDocuments,
    getMyDocumentStats,
    getRecentDocuments,
    updateDocumentType,
    updateDocumentTypeStatus,
    uploadDocument,
    verifyDocument,
} from "./document.service.ts";
import {
    createDocumentTypeSchema,
    documentIdSchema,
    documentTypeIdSchema,
    employeeDocumentFiltersSchema,
    employeeIdSchema,
    getDocumentTypesQuerySchema,
    getEmployeeDocumentsQuerySchema,
    updateDocumentTypeSchema,
    updateDocumentTypeStatusSchema,
    uploadDocumentSchema,
    verifyDocumentSchema,
} from "./document.validator.ts";

const ok = (res: Response, data: unknown, message: string, status = 200) =>
    res.status(status).json({ success: true, message, data });

/* ----------------------------- Document types ----------------------------- */

export const createDocumentTypeController = async (req: Request, res: Response) => {
    const data = createDocumentTypeSchema.parse(req.body);
    return ok(res, await createDocumentType(data), "Document type created", 201);
};

export const getDocumentTypesController = async (req: Request, res: Response) => {
    const filters = getDocumentTypesQuerySchema.parse(req.query);
    return ok(res, await getDocumentTypes(filters, req.user!), "Document types retrieved");
};

export const updateDocumentTypeController = async (req: Request, res: Response) => {
    const { id } = documentTypeIdSchema.parse(req.params);
    const data = updateDocumentTypeSchema.parse(req.body);
    return ok(res, await updateDocumentType(id, data), "Document type updated");
};

export const updateDocumentTypeStatusController = async (req: Request, res: Response) => {
    const { id } = documentTypeIdSchema.parse(req.params);
    const { isActive } = updateDocumentTypeStatusSchema.parse(req.body);
    return ok(
        res,
        await updateDocumentTypeStatus(id, isActive),
        isActive ? "Document type turned on" : "Document type turned off"
    );
};

export const deleteDocumentTypeController = async (req: Request, res: Response) => {
    const { id } = documentTypeIdSchema.parse(req.params);
    return ok(res, await deleteDocumentType(id), "Document type deleted");
};

/* --------------------------------- Upload --------------------------------- */

const requireFile = (req: Request) => {
    if (!req.file) throw new AppError("Choose a file to upload.", 400, "FILE_REQUIRED");
    return req.file;
};

export const selfUploadDocumentController = async (req: Request, res: Response) => {
    const data = uploadDocumentSchema.parse(req.body);
    const file = requireFile(req);

    const document = await uploadDocument({
        employeeId: req.user!.id,
        file,
        documentTypeId: data.documentTypeId,
        expiryDate: data.expiry_date,
        notes: data.notes,
        uploadedBy: req.user!.id,
        uploadedByRole: req.user!.role,
    });
    return ok(res, document, "Document uploaded. HR will review it.", 201);
};

export const uploadEmployeeDocumentController = async (req: Request, res: Response) => {
    const { employeeId } = employeeIdSchema.parse(req.params);
    const data = uploadDocumentSchema.parse(req.body);
    const file = requireFile(req);

    // Admin/HR may upload for anyone; everyone else only for themselves.
    const staff = req.user!.role === "admin" || req.user!.role === "hr";
    if (!staff && req.user!.id !== employeeId) {
        throw new AppError("You can only upload documents to your own profile.", 403, "FORBIDDEN");
    }

    const document = await uploadDocument({
        employeeId,
        file,
        documentTypeId: data.documentTypeId,
        expiryDate: data.expiry_date,
        notes: data.notes,
        uploadedBy: req.user!.id,
        uploadedByRole: req.user!.role,
    });
    return ok(res, document, document.status === "approved" ? "Document added" : "Document uploaded for review", 201);
};

/* ---------------------------------- Lists --------------------------------- */

export const getAllEmployeeDocumentsController = async (req: Request, res: Response) => {
    const query = getEmployeeDocumentsQuerySchema.parse(req.query);
    const result = await getAllEmployeeDocuments(query);
    return res.status(200).json({ success: true, message: "Documents retrieved", ...result });
};

export const getEmployeeDocumentsController = async (req: Request, res: Response) => {
    const { employeeId } = employeeIdSchema.parse(req.params);
    const filters = employeeDocumentFiltersSchema.parse(req.query);
    return ok(res, await getEmployeeDocuments(employeeId, req.user!, filters), "Employee documents retrieved");
};

export const getEmployeeChecklistController = async (req: Request, res: Response) => {
    const { employeeId } = employeeIdSchema.parse(req.params);
    return ok(res, await getEmployeeDocumentChecklist(employeeId, req.user!), "Checklist retrieved");
};

export const getMyDocumentsController = async (req: Request, res: Response) => {
    const filters = employeeDocumentFiltersSchema.parse(req.query);
    return ok(res, await getMyDocuments(req.user!, filters), "Your documents retrieved");
};

export const getMyChecklistController = async (req: Request, res: Response) =>
    ok(res, await getDocumentChecklist(req.user!.id), "Checklist retrieved");

export const getMyDocumentStatsController = async (req: Request, res: Response) =>
    ok(res, await getMyDocumentStats(req.user!.id), "Document statistics retrieved");

/* -------------------------------- Overview -------------------------------- */

export const getDocumentsStatsController = async (_req: Request, res: Response) =>
    ok(res, await getDocumentsStats(), "Document statistics retrieved");

export const getRecentDocumentsController = async (_req: Request, res: Response) =>
    ok(res, await getRecentDocuments(), "Recent documents retrieved");

export const getExpiringDocumentsController = async (_req: Request, res: Response) =>
    ok(res, await getExpiringDocuments(), "Expiring documents retrieved");

export const getExpiredDocumentsController = async (_req: Request, res: Response) =>
    ok(res, await getExpiredDocuments(), "Expired documents retrieved");

/* ----------------------------- Single document ---------------------------- */

export const getDocumentByIdController = async (req: Request, res: Response) => {
    const { documentId } = documentIdSchema.parse(req.params);
    return ok(res, await getDocumentById(documentId, req.user!), "Document retrieved");
};

export const getDocumentDownloadUrlController = async (req: Request, res: Response) => {
    const { documentId } = documentIdSchema.parse(req.params);
    res.set("Cache-Control", "private, no-store");
    return ok(res, await getDocumentDownloadUrl(documentId, req.user!), "Download link created");
};

export const verifyDocumentController = async (req: Request, res: Response) => {
    const { documentId } = documentIdSchema.parse(req.params);
    const { status, notes } = verifyDocumentSchema.parse(req.body);
    const document = await verifyDocument(documentId, status, notes, req.user!);
    return ok(res, document, status === "approved" ? "Document approved" : "Document rejected");
};

export const deleteEmployeeDocumentController = async (req: Request, res: Response) => {
    const { documentId } = documentIdSchema.parse(req.params);
    return ok(res, await deleteEmployeeDocument(documentId, req.user!), "Document deleted");
};
