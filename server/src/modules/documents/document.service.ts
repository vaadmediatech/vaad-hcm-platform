import path from "path";
import { DocumentCategory, DocumentStatus, Prisma } from "@prisma/client";
import { DateTime } from "luxon";
import { AppError } from "../../errors/appError.ts";
import prisma from "../../config/prisma.ts";
import { deleteFromStorage, getAvatarUrl, getPresignedUrl, uploadFileToS3 } from "../../config/storage.ts";
import { AuthenticatedUser } from "../../middlewares/auth.ts";
import { assertCanAccessEmployee } from "../../utils/access.ts";
import { BLOCKED_STATUSES } from "../auth/auth.sessions.ts";
import { notifySafely } from "../notifications/notification.service.ts";
import { notifyDocumentAddedByHr, notifyDocumentReviewed, notifyDocumentSubmitted } from "./document.notifications.ts";
import {
    CreateDocumentTypeDto,
    EmployeeDocumentFilters,
    GetDocumentTypesInput,
    GetEmployeeDocumentsInput,
    UpdateDocumentTypeDto,
    UploadDocumentDto,
} from "./document.types.ts";

/*
 * Employee documents.
 *
 * "Current" document: for each person and document type, the newest upload that
 * wasn't rejected. Older uploads are kept as history but no longer count: an expired
 * passport that has been replaced doesn't raise an alert, and the required-documents
 * checklist looks at the current one only.
 *
 * Expiry dates are calendar dates (@db.Date, UTC midnight); "today" is today's date in
 * Lagos expressed the same way.
 */

export const DOCUMENT_ZONE = "Africa/Lagos";
export const EXPIRY_WINDOW_DAYS = 30;
const DAY_MS = 86_400_000;

export const VALID_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "doc", "docx"];
const DEFAULT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];

const isStaff = (role: string) => role === "admin" || role === "hr";

/** Today's calendar date in Lagos, as UTC midnight (the shape of a @db.Date value). */
export const documentToday = () =>
    new Date(`${DateTime.now().setZone(DOCUMENT_ZONE).toISODate()}T00:00:00.000Z`);

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

export type ExpiryStatus = "none" | "valid" | "expiring" | "expired";

export const expiryStatusOf = (expiryDate: Date | null, today = documentToday()): ExpiryStatus => {
    if (!expiryDate) return "none";
    if (expiryDate < today) return "expired";
    if (expiryDate <= addDays(today, EXPIRY_WINDOW_DAYS)) return "expiring";
    return "valid";
};

/** Whole days from today until the expiry date (negative once expired). */
export const daysUntil = (expiryDate: Date, today = documentToday()) =>
    Math.round((expiryDate.getTime() - today.getTime()) / DAY_MS);

const activeEmployeeWhere: Prisma.EmployeeWhereInput = { status: { notIn: BLOCKED_STATUSES } };

const fullName = (person: { first_name: string; last_name: string } | null | undefined) =>
    person ? `${person.first_name} ${person.last_name}` : null;

/** Storage-safe version of an uploaded file name (keeps the extension). */
const safeFileName = (name: string) => {
    const ext = path.extname(name).toLowerCase();
    const base = path
        .basename(name, path.extname(name))
        .normalize("NFKD")
        .replace(/[^\w.-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);
    return `${base || "document"}${ext}`;
};

/* ------------------------------------------------------------------ */
/* Current documents                                                   */
/* ------------------------------------------------------------------ */

type CurrentKey = `${string}:${string}`;

/**
 * IDs of current documents (newest non-rejected per person and type) for current
 * employees, optionally limited to some people. Map key: `${employeeId}:${typeId}`.
 */
const getCurrentDocumentIds = async (employeeIds?: string[]) => {
    const rows = await prisma.employeeDocument.findMany({
        where: {
            status: { not: "rejected" },
            employee: activeEmployeeWhere,
            ...(employeeIds ? { employeeId: { in: employeeIds } } : {}),
        },
        select: { id: true, employeeId: true, documentTypeId: true },
        orderBy: { uploadedAt: "desc" },
    });

    const current = new Map<CurrentKey, string>();
    for (const row of rows) {
        const key: CurrentKey = `${row.employeeId}:${row.documentTypeId}`;
        if (!current.has(key)) current.set(key, row.id);
    }
    return current;
};

/* ------------------------------------------------------------------ */
/* Document types                                                      */
/* ------------------------------------------------------------------ */

const checkExtensions = (extensions: string[]) => {
    const invalid = extensions.filter((extension) => !VALID_EXTENSIONS.includes(extension.toLowerCase()));
    if (invalid.length > 0) {
        throw new AppError(`Invalid file extension(s): ${invalid.join(", ")}`, 400, "INVALID_FILE_EXTENSION");
    }
};

export const createDocumentType = async (data: CreateDocumentTypeDto) => {
    const name = data.name.trim();
    const existing = await prisma.documentType.findFirst({
        where: { name: { equals: name, mode: "insensitive" } },
        select: { id: true },
    });
    if (existing) {
        throw new AppError("A document type with this name already exists.", 409, "DOCUMENT_TYPE_ALREADY_EXISTS");
    }

    if (!Object.values(DocumentCategory).includes(data.category)) {
        throw new AppError("Invalid document category", 400, "INVALID_DOCUMENT_CATEGORY");
    }

    const extensions = [...new Set((data.allowedExtensions ?? DEFAULT_EXTENSIONS).map((e) => e.toLowerCase()))];
    checkExtensions(extensions);

    return prisma.documentType.create({
        data: {
            name,
            category: data.category,
            description: data.description?.trim() || null,
            isRequired: data.isRequired ?? false,
            hasExpiry: data.hasExpiry ?? false,
            allowedExtensions: extensions,
            maxSizeMb: data.maxSizeMb ?? 5,
            isActive: data.isActive ?? true,
        },
    });
};

/** Admin/HR see every type; everyone else only active ones (what they can upload). */
export const getDocumentTypes = async (filters: GetDocumentTypesInput, user: { role: string }) => {
    const { search, requirement, status } = filters;
    const staff = isStaff(user.role);

    const types = await prisma.documentType.findMany({
        where: {
            ...(search && {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { description: { contains: search, mode: "insensitive" } },
                ],
            }),
            ...(requirement && { isRequired: requirement === "required" }),
            ...(staff
                ? status && { isActive: status === "active" }
                : { isActive: true }),
        },
        select: {
            id: true,
            name: true,
            description: true,
            category: true,
            isRequired: true,
            hasExpiry: true,
            allowedExtensions: true,
            maxSizeMb: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
            ...(staff && { _count: { select: { employeeDocuments: true } } }),
        },
        orderBy: [{ isRequired: "desc" }, { name: "asc" }],
    });

    return types.map(({ _count, ...type }: typeof types[number] & { _count?: { employeeDocuments: number } }) => ({
        ...type,
        ...(staff && { documentCount: _count?.employeeDocuments ?? 0 }),
    }));
};

export const updateDocumentType = async (id: string, data: UpdateDocumentTypeDto) => {
    const existing = await prisma.documentType.findUnique({ where: { id } });
    if (!existing) {
        throw new AppError("Document type not found", 404, "DOCUMENT_TYPE_NOT_FOUND");
    }

    const name = data.name?.trim();
    if (name && name.toLowerCase() !== existing.name.toLowerCase()) {
        const duplicate = await prisma.documentType.findFirst({
            where: { name: { equals: name, mode: "insensitive" }, id: { not: id } },
            select: { id: true },
        });
        if (duplicate) {
            throw new AppError("A document type with this name already exists.", 409, "DOCUMENT_TYPE_ALREADY_EXISTS");
        }
    }

    if (data.category && !Object.values(DocumentCategory).includes(data.category)) {
        throw new AppError("Invalid document category", 400, "INVALID_DOCUMENT_CATEGORY");
    }

    const extensions = data.allowedExtensions
        ? [...new Set(data.allowedExtensions.map((e) => e.toLowerCase()))]
        : undefined;
    if (extensions) checkExtensions(extensions);

    return prisma.documentType.update({
        where: { id },
        data: {
            ...(name !== undefined && { name }),
            ...(data.category !== undefined && { category: data.category }),
            ...(data.description !== undefined && { description: data.description?.trim() || null }),
            ...(data.isRequired !== undefined && { isRequired: data.isRequired }),
            ...(data.hasExpiry !== undefined && { hasExpiry: data.hasExpiry }),
            ...(extensions !== undefined && { allowedExtensions: extensions }),
            ...(data.maxSizeMb !== undefined && { maxSizeMb: data.maxSizeMb }),
            ...(data.isActive !== undefined && { isActive: data.isActive }),
        },
    });
};

export const updateDocumentTypeStatus = async (id: string, isActive: boolean) => {
    const existing = await prisma.documentType.findUnique({ where: { id }, select: { id: true } });
    if (!existing) {
        throw new AppError("Document type not found", 404, "DOCUMENT_TYPE_NOT_FOUND");
    }
    return prisma.documentType.update({ where: { id }, data: { isActive } });
};

export const deleteDocumentType = async (id: string) => {
    const existing = await prisma.documentType.findUnique({
        where: { id },
        select: { id: true, name: true, _count: { select: { employeeDocuments: true } } },
    });
    if (!existing) {
        throw new AppError("Document type not found", 404, "DOCUMENT_TYPE_NOT_FOUND");
    }
    if (existing._count.employeeDocuments > 0) {
        throw new AppError(
            "This document type has documents uploaded against it, so it can't be deleted. Turn it off instead.",
            409,
            "DOCUMENT_TYPE_IN_USE"
        );
    }
    await prisma.documentType.delete({ where: { id } });
    return { id: existing.id, name: existing.name };
};

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */

/**
 * Stores a document for an employee.
 * - The type must be active, and the file must match its extensions and size limit.
 * - Types with an expiry need an expiry date that hasn't passed yet.
 * - Admin/HR uploading for someone else: approved straight away. Everything else
 *   (including admin/HR uploading their own) waits for review.
 */
export const uploadDocument = async (data: UploadDocumentDto) => {
    const documentType = await prisma.documentType.findUnique({ where: { id: data.documentTypeId } });
    if (!documentType) {
        throw new AppError("Document type not found", 404, "INVALID_DOCUMENT_TYPE");
    }
    if (!documentType.isActive) {
        throw new AppError(`${documentType.name} is no longer collected.`, 400, "DOCUMENT_TYPE_INACTIVE");
    }

    const employee = await prisma.employee.findUnique({
        where: { id: data.employeeId },
        select: { id: true, status: true },
    });
    if (!employee) {
        throw new AppError("Employee not found", 404, "EMPLOYEE_NOT_FOUND");
    }

    const extension = path.extname(data.file.originalname).replace(".", "").toLowerCase();
    if (!documentType.allowedExtensions.includes(extension)) {
        throw new AppError(
            `${documentType.name} must be one of: ${documentType.allowedExtensions.map((e) => e.toUpperCase()).join(", ")}.`,
            400,
            "INVALID_FILE_TYPE"
        );
    }

    const fileSizeMb = data.file.size / (1024 * 1024);
    if (fileSizeMb > documentType.maxSizeMb) {
        throw new AppError(`The file is larger than ${documentType.maxSizeMb} MB.`, 400, "FILE_TOO_LARGE");
    }

    let expiryDate: Date | null = null;
    if (documentType.hasExpiry) {
        if (!data.expiryDate) {
            throw new AppError(`${documentType.name} needs an expiry date.`, 400, "EXPIRY_DATE_REQUIRED");
        }
        if (data.expiryDate < documentToday()) {
            throw new AppError("That expiry date has already passed. Upload a valid document.", 400, "DOCUMENT_EXPIRED");
        }
        expiryDate = data.expiryDate;
    }

    const autoApprove = isStaff(data.uploadedByRole) && data.uploadedBy !== data.employeeId;

    const key = `employees/${data.employeeId}/documents/${data.documentTypeId}/${Date.now()}-${safeFileName(data.file.originalname)}`;
    await uploadFileToS3(key, data.file.buffer, data.file.mimetype);

    let document;
    try {
        document = await prisma.employeeDocument.create({
            data: {
                employeeId: data.employeeId,
                documentTypeId: data.documentTypeId,
                fileName: data.file.originalname.slice(0, 255),
                fileUrl: key,
                fileSizeMb: Math.round(fileSizeMb * 100) / 100,
                expiryDate,
                notes: data.notes?.trim() || null,
                uploadedBy: data.uploadedBy,
                status: autoApprove ? "approved" : "pending",
                verifiedBy: autoApprove ? data.uploadedBy : null,
                verifiedAt: autoApprove ? new Date() : null,
            },
            include: { documentType: { select: { id: true, name: true } } },
        });
    } catch (error) {
        // Don't leave an orphaned file behind when the record couldn't be saved.
        await deleteFromStorage(key).catch(() => undefined);
        throw error;
    }

    if (autoApprove) {
        await notifySafely(() => notifyDocumentAddedByHr(document));
    } else {
        await notifySafely(() => notifyDocumentSubmitted(document));
    }

    return document;
};

/* ------------------------------------------------------------------ */
/* Lists                                                               */
/* ------------------------------------------------------------------ */

const documentListInclude = {
    documentType: { select: { id: true, name: true, category: true, hasExpiry: true, isRequired: true } },
    employee: {
        select: { id: true, first_name: true, last_name: true, email: true, job_title: true, avatar_url: true, status: true },
    },
    verifier: { select: { first_name: true, last_name: true } },
    uploader: { select: { id: true, first_name: true, last_name: true } },
} satisfies Prisma.EmployeeDocumentInclude;

type ListedDocument = Prisma.EmployeeDocumentGetPayload<{ include: typeof documentListInclude }>;

/** The shape every document list returns. File links come from the download endpoint. */
const formatDocument = async (document: ListedDocument, current: Map<CurrentKey, string>, today: Date) => ({
    id: document.id,
    employeeId: document.employeeId,
    fileName: document.fileName,
    fileSizeMb: document.fileSizeMb === null ? null : Number(document.fileSizeMb),
    status: document.status,
    notes: document.notes,
    expiryDate: document.expiryDate,
    expiry_status: expiryStatusOf(document.expiryDate, today),
    is_current: current.get(`${document.employeeId}:${document.documentTypeId}`) === document.id,
    uploadedAt: document.uploadedAt,
    verifiedAt: document.verifiedAt,
    verified_by_name: fullName(document.verifier),
    uploaded_by_name: fullName(document.uploader),
    uploaded_by_self: document.uploadedBy === document.employeeId,
    documentType: document.documentType,
    employee: {
        id: document.employee.id,
        first_name: document.employee.first_name,
        last_name: document.employee.last_name,
        email: document.employee.email,
        job_title: document.employee.job_title,
        avatar_url: await getAvatarUrl(document.employee.avatar_url),
    },
});

const searchWhere = (search: string): Prisma.EmployeeDocumentWhereInput => ({
    OR: [
        { fileName: { contains: search, mode: "insensitive" } },
        { documentType: { name: { contains: search, mode: "insensitive" } } },
        { employee: { first_name: { contains: search, mode: "insensitive" } } },
        { employee: { last_name: { contains: search, mode: "insensitive" } } },
        { employee: { email: { contains: search, mode: "insensitive" } } },
    ],
});

/** Every employee's documents (admin/HR), paginated, with a count per status. */
export const getAllEmployeeDocuments = async ({
    status,
    employee_id,
    search,
    document_type_id,
    expiry,
    page = 1,
    limit = 10,
}: GetEmployeeDocumentsInput) => {
    const today = documentToday();
    const skip = (page - 1) * limit;

    const base: Prisma.EmployeeDocumentWhereInput = {
        ...(employee_id && { employeeId: employee_id }),
        ...(document_type_id && { documentTypeId: document_type_id }),
        ...(search && searchWhere(search)),
        ...(expiry === "expired" && { expiryDate: { lt: today } }),
        ...(expiry === "expiring" && { expiryDate: { gte: today, lte: addDays(today, EXPIRY_WINDOW_DAYS) } }),
    };
    const where: Prisma.EmployeeDocumentWhereInput = { ...base, ...(status && { status: status as DocumentStatus }) };

    const [documents, total, grouped, current] = await Promise.all([
        prisma.employeeDocument.findMany({
            where,
            skip,
            take: limit,
            include: documentListInclude,
            orderBy: { uploadedAt: "desc" },
        }),
        prisma.employeeDocument.count({ where }),
        prisma.employeeDocument.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
        getCurrentDocumentIds(),
    ]);

    const counts = { all: 0, pending: 0, approved: 0, rejected: 0 };
    for (const row of grouped) {
        counts[row.status] = row._count._all;
        counts.all += row._count._all;
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        data: await Promise.all(documents.map((document) => formatDocument(document, current, today))),
        counts,
        pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
    };
};

/** One person's documents (no pagination: a person has a handful). */
const fetchEmployeeDocuments = async (employeeId: string, filters?: EmployeeDocumentFilters) => {
    const today = documentToday();
    const [documents, current] = await Promise.all([
        prisma.employeeDocument.findMany({
            where: {
                employeeId,
                ...(filters?.status && { status: filters.status }),
                ...(filters?.document_type_id && { documentTypeId: filters.document_type_id }),
                ...(filters?.search && {
                    OR: [
                        { fileName: { contains: filters.search, mode: "insensitive" } },
                        { documentType: { name: { contains: filters.search, mode: "insensitive" } } },
                    ],
                }),
            },
            include: documentListInclude,
            orderBy: { uploadedAt: "desc" },
        }),
        getCurrentDocumentIds([employeeId]),
    ]);
    return Promise.all(documents.map((document) => formatDocument(document, current, today)));
};

export const getMyDocuments = (user: AuthenticatedUser, filters?: EmployeeDocumentFilters) =>
    fetchEmployeeDocuments(user.id, filters);

export const getEmployeeDocuments = async (
    employeeId: string,
    user: AuthenticatedUser,
    filters?: EmployeeDocumentFilters
) => {
    await assertCanAccessEmployee(user, employeeId);
    return fetchEmployeeDocuments(employeeId, filters);
};

/* ------------------------------------------------------------------ */
/* Required-documents checklist                                        */
/* ------------------------------------------------------------------ */

export type ChecklistState = "missing" | "pending" | "rejected" | "approved" | "expiring" | "expired";

/**
 * For each active required document type: where this person stands. Uses the current
 * document; when the only upload was rejected, the state is "rejected" (needs redoing).
 */
export const getDocumentChecklist = async (employeeId: string) => {
    const today = documentToday();
    const [types, documents] = await Promise.all([
        prisma.documentType.findMany({
            where: { isActive: true, isRequired: true },
            select: { id: true, name: true, category: true, hasExpiry: true, allowedExtensions: true, maxSizeMb: true },
            orderBy: { name: "asc" },
        }),
        prisma.employeeDocument.findMany({
            where: { employeeId },
            select: { id: true, documentTypeId: true, status: true, expiryDate: true, uploadedAt: true, notes: true },
            orderBy: { uploadedAt: "desc" },
        }),
    ]);

    const items = types.map((type) => {
        const forType = documents.filter((d) => d.documentTypeId === type.id);
        const current = forType.find((d) => d.status !== "rejected");
        const latest = forType[0];

        let state: ChecklistState = "missing";
        let document = current ?? latest ?? null;
        if (current) {
            if (current.status === "pending") state = "pending";
            else {
                const expiry = expiryStatusOf(current.expiryDate, today);
                state = expiry === "expired" ? "expired" : expiry === "expiring" ? "expiring" : "approved";
            }
        } else if (latest) {
            state = "rejected";
            document = latest;
        }

        return {
            documentType: type,
            state,
            document: document
                ? {
                      id: document.id,
                      status: document.status,
                      expiryDate: document.expiryDate,
                      uploadedAt: document.uploadedAt,
                      notes: document.notes,
                  }
                : null,
        };
    });

    const done = items.filter((item) => item.state === "approved" || item.state === "expiring").length;
    return {
        items,
        required: items.length,
        complete: done,
        needsAction: items.filter((item) => ["missing", "rejected", "expired"].includes(item.state)).length,
    };
};

export const getEmployeeDocumentChecklist = async (employeeId: string, user: AuthenticatedUser) => {
    await assertCanAccessEmployee(user, employeeId);
    return getDocumentChecklist(employeeId);
};

/* ------------------------------------------------------------------ */
/* Single document                                                     */
/* ------------------------------------------------------------------ */

const findDocumentOrThrow = async (documentId: string) => {
    const document = await prisma.employeeDocument.findUnique({ where: { id: documentId }, include: documentListInclude });
    if (!document) throw new AppError("Document not found", 404, "DOCUMENT_NOT_FOUND");
    return document;
};

export const getDocumentById = async (documentId: string, user: AuthenticatedUser) => {
    const document = await findDocumentOrThrow(documentId);
    await assertCanAccessEmployee(user, document.employeeId);

    const [current, history] = await Promise.all([
        getCurrentDocumentIds([document.employeeId]),
        prisma.employeeDocument.findMany({
            where: { employeeId: document.employeeId, documentTypeId: document.documentTypeId, id: { not: document.id } },
            select: { id: true, fileName: true, status: true, uploadedAt: true, expiryDate: true },
            orderBy: { uploadedAt: "desc" },
            take: 10,
        }),
    ]);

    const formatted = await formatDocument(document, current, documentToday());
    return {
        ...formatted,
        // Short-lived link for the preview pane.
        previewUrl: await getPresignedUrl(document.fileUrl, 900, document.fileName).catch(() => null),
        mimeType: mimeFromName(document.fileName),
        history,
    };
};

const mimeFromName = (name: string) => {
    const ext = path.extname(name).replace(".", "").toLowerCase();
    if (ext === "pdf") return "application/pdf";
    if (["jpg", "jpeg"].includes(ext)) return "image/jpeg";
    if (ext === "png") return "image/png";
    return "application/octet-stream";
};

export const getDocumentDownloadUrl = async (documentId: string, user: AuthenticatedUser) => {
    const document = await prisma.employeeDocument.findUnique({
        where: { id: documentId },
        select: { employeeId: true, fileUrl: true, fileName: true },
    });
    if (!document) throw new AppError("Document not found", 404, "DOCUMENT_NOT_FOUND");

    await assertCanAccessEmployee(user, document.employeeId);

    const url = await getPresignedUrl(document.fileUrl, 900, document.fileName, "attachment");
    return { url, expires_in: 900 };
};

/* ------------------------------------------------------------------ */
/* Review                                                              */
/* ------------------------------------------------------------------ */

/**
 * Approves or rejects a pending document. Atomic, so two reviewers can't both act on
 * it (the second gets 409). Nobody reviews their own document, except admins.
 */
export const verifyDocument = async (
    documentId: string,
    status: "approved" | "rejected",
    notes: string | undefined,
    user: AuthenticatedUser
) => {
    if (!isStaff(user.role)) {
        throw new AppError("You are not authorized to verify documents", 403, "FORBIDDEN");
    }

    const existing = await prisma.employeeDocument.findUnique({
        where: { id: documentId },
        select: { id: true, employeeId: true, status: true },
    });
    if (!existing) throw new AppError("Document not found", 404, "DOCUMENT_NOT_FOUND");

    if (existing.employeeId === user.id && user.role !== "admin") {
        throw new AppError("You can't review your own document. Ask another HR colleague or an admin.", 403, "FORBIDDEN");
    }

    const reason = notes?.trim();
    if (status === "rejected" && !reason) {
        throw new AppError("Say why the document is rejected, so they can fix it.", 400, "REJECTION_REASON_REQUIRED");
    }

    const result = await prisma.employeeDocument.updateMany({
        where: { id: documentId, status: "pending" },
        data: { status, verifiedBy: user.id, verifiedAt: new Date(), ...(reason !== undefined && { notes: reason || null }) },
    });
    if (result.count === 0) {
        throw new AppError("This document has already been reviewed.", 409, "ALREADY_PROCESSED");
    }

    const document = await prisma.employeeDocument.findUniqueOrThrow({
        where: { id: documentId },
        include: { documentType: { select: { id: true, name: true } } },
    });

    await notifySafely(() => notifyDocumentReviewed(document, user.id));
    return document;
};

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

/** Current, non-rejected documents of current employees that expire within the window or have expired. */
export const getExpiryAlerts = async () => {
    const today = documentToday();
    const current = await getCurrentDocumentIds();
    const documents = await prisma.employeeDocument.findMany({
        where: {
            id: { in: [...current.values()] },
            expiryDate: { not: null, lte: addDays(today, EXPIRY_WINDOW_DAYS) },
        },
        include: documentListInclude,
        orderBy: { expiryDate: "asc" },
    });

    const formatted = await Promise.all(
        documents.map(async (document) => ({
            ...(await formatDocument(document, current, today)),
            days_left: daysUntil(document.expiryDate!, today),
        }))
    );

    return {
        expiring: formatted.filter((d) => d.expiry_status === "expiring"),
        expired: formatted.filter((d) => d.expiry_status === "expired"),
    };
};

export const getExpiringDocuments = async () => (await getExpiryAlerts()).expiring;
export const getExpiredDocuments = async () => (await getExpiryAlerts()).expired;

/** Company-wide figures, plus who is missing required documents. */
export const getDocumentsStats = async () => {
    const today = documentToday();

    const [grouped, requiredTypes, employees, current] = await Promise.all([
        prisma.employeeDocument.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.documentType.findMany({
            where: { isActive: true, isRequired: true },
            select: { id: true, name: true },
            orderBy: { name: "asc" },
        }),
        prisma.employee.findMany({ where: activeEmployeeWhere, select: { id: true } }),
        getCurrentDocumentIds(),
    ]);

    const counts = { total: 0, pending: 0, approved: 0, rejected: 0 };
    for (const row of grouped) {
        counts[row.status] = row._count._all;
        counts.total += row._count._all;
    }

    const currentDocs = await prisma.employeeDocument.findMany({
        where: { id: { in: [...current.values()] } },
        select: { employeeId: true, documentTypeId: true, status: true, expiryDate: true },
    });
    const byKey = new Map(currentDocs.map((d) => [`${d.employeeId}:${d.documentTypeId}`, d]));

    let expiring = 0;
    let expired = 0;
    for (const doc of currentDocs) {
        const state = expiryStatusOf(doc.expiryDate, today);
        if (state === "expiring") expiring++;
        if (state === "expired") expired++;
    }

    const byType = requiredTypes.map((type) => {
        let complete = 0;
        let pending = 0;
        let missing = 0;
        for (const employee of employees) {
            const doc = byKey.get(`${employee.id}:${type.id}`);
            if (!doc) missing++;
            else if (doc.status === "pending") pending++;
            else if (expiryStatusOf(doc.expiryDate, today) === "expired") missing++;
            else complete++;
        }
        return { id: type.id, name: type.name, complete, pending, missing };
    });

    const employeesComplete = employees.filter((employee) =>
        requiredTypes.every((type) => {
            const doc = byKey.get(`${employee.id}:${type.id}`);
            return doc && doc.status === "approved" && expiryStatusOf(doc.expiryDate, today) !== "expired";
        })
    ).length;

    return {
        ...counts,
        // Kept for older clients: "verified" means approved.
        verified: counts.approved,
        expiring,
        expired,
        compliance: {
            activeEmployees: employees.length,
            requiredTypes: requiredTypes.length,
            employeesComplete,
            missingItems: byType.reduce((sum, type) => sum + type.missing, 0),
            byType,
        },
    };
};

/** The newest uploads, for the overview. */
export const getRecentDocuments = async () => {
    const today = documentToday();
    const [documents, current] = await Promise.all([
        prisma.employeeDocument.findMany({ include: documentListInclude, orderBy: { uploadedAt: "desc" }, take: 6 }),
        getCurrentDocumentIds(),
    ]);
    return Promise.all(documents.map((document) => formatDocument(document, current, today)));
};

export const getMyDocumentStats = async (employeeId: string) => {
    const [grouped, checklist] = await Promise.all([
        prisma.employeeDocument.groupBy({ by: ["status"], where: { employeeId }, _count: { _all: true } }),
        getDocumentChecklist(employeeId),
    ]);
    const counts = { total: 0, pending: 0, approved: 0, rejected: 0 };
    for (const row of grouped) {
        counts[row.status] = row._count._all;
        counts.total += row._count._all;
    }
    return {
        ...counts,
        // Kept for older clients.
        needsAttention: checklist.needsAction,
        required: checklist.required,
        complete: checklist.complete,
    };
};

/* ------------------------------------------------------------------ */
/* Delete                                                              */
/* ------------------------------------------------------------------ */

/**
 * Admin/HR delete any document. Anyone may withdraw their own document while it is
 * still pending (wrong file); reviewed documents are kept as a record.
 */
export const deleteEmployeeDocument = async (documentId: string, user: AuthenticatedUser) => {
    const document = await prisma.employeeDocument.findUnique({
        where: { id: documentId },
        select: { id: true, employeeId: true, status: true, fileUrl: true },
    });
    if (!document) throw new AppError("Document not found", 404, "DOCUMENT_NOT_FOUND");

    if (!isStaff(user.role)) {
        if (document.employeeId !== user.id) {
            throw new AppError("You are not authorized to delete this document", 403, "FORBIDDEN");
        }
        if (document.status !== "pending") {
            throw new AppError("Reviewed documents can't be deleted. Upload a new one instead.", 400, "DOCUMENT_ALREADY_REVIEWED");
        }
    }

    const result = await prisma.employeeDocument.deleteMany({
        where: { id: documentId, ...(isStaff(user.role) ? {} : { status: "pending" }) },
    });
    if (result.count === 0) {
        throw new AppError("This document has just been reviewed and can no longer be withdrawn.", 409, "ALREADY_PROCESSED");
    }

    // The record is gone; a leftover file is harmless, so don't fail the request over it.
    await deleteFromStorage(document.fileUrl).catch((error) =>
        console.warn(`Could not delete stored file for document ${documentId}:`, error)
    );

    return { id: document.id };
};
