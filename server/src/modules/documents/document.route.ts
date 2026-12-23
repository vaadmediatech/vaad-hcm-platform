import express from "express";
import { authenticate } from "../../middlewares/auth.ts";
import { requireRoles } from "../../middlewares/role.ts";
import upload from "../../middlewares/upload.ts";
import { asyncHandler } from "../../utils/asyncHandler.ts";
import {
    createDocumentTypeController,
    deleteDocumentTypeController,
    deleteEmployeeDocumentController,
    getAllEmployeeDocumentsController,
    getDocumentByIdController,
    getDocumentDownloadUrlController,
    getDocumentsStatsController,
    getDocumentTypesController,
    getEmployeeChecklistController,
    getEmployeeDocumentsController,
    getExpiredDocumentsController,
    getExpiringDocumentsController,
    getMyChecklistController,
    getMyDocumentsController,
    getMyDocumentStatsController,
    getRecentDocumentsController,
    selfUploadDocumentController,
    updateDocumentTypeController,
    updateDocumentTypeStatusController,
    uploadEmployeeDocumentController,
    verifyDocumentController,
} from "./document.controller.ts";

const documentRouter = express.Router();
const staff = requireRoles("admin", "hr");

documentRouter.use(authenticate);

// Document types: everyone reads the active ones; admin/HR manage them.
documentRouter.get("/types", asyncHandler(getDocumentTypesController));
documentRouter.post("/", staff, asyncHandler(createDocumentTypeController));
documentRouter.patch("/types/:id", staff, asyncHandler(updateDocumentTypeController));
documentRouter.patch("/types/:id/status", staff, asyncHandler(updateDocumentTypeStatusController));
documentRouter.delete("/types/:id", staff, asyncHandler(deleteDocumentTypeController));

// Company-wide (admin/HR).
documentRouter.get("/", staff, asyncHandler(getAllEmployeeDocumentsController));
documentRouter.get("/stats", staff, asyncHandler(getDocumentsStatsController));
documentRouter.get("/recent", staff, asyncHandler(getRecentDocumentsController));
documentRouter.get("/expiring", staff, asyncHandler(getExpiringDocumentsController));
documentRouter.get("/expired", staff, asyncHandler(getExpiredDocumentsController));

// The signed-in person's own documents.
documentRouter.get("/my", asyncHandler(getMyDocumentsController));
documentRouter.get("/my/stats", asyncHandler(getMyDocumentStatsController));
documentRouter.get("/my/checklist", asyncHandler(getMyChecklistController));
documentRouter.post("/me", upload.single("file"), asyncHandler(selfUploadDocumentController));

// One employee's documents (record-level access checked in the service).
documentRouter.post("/employee/:employeeId", upload.single("file"), asyncHandler(uploadEmployeeDocumentController));
documentRouter.get("/employee/:employeeId", asyncHandler(getEmployeeDocumentsController));
documentRouter.get("/employee/:employeeId/checklist", asyncHandler(getEmployeeChecklistController));

// One document.
documentRouter.get("/download/:documentId", asyncHandler(getDocumentDownloadUrlController));
documentRouter.patch("/verify/:documentId", staff, asyncHandler(verifyDocumentController));
documentRouter.get("/:documentId", asyncHandler(getDocumentByIdController));
// Admin/HR delete any; the owner may withdraw their own pending upload (checked in the service).
documentRouter.delete("/:documentId", asyncHandler(deleteEmployeeDocumentController));

export default documentRouter;
