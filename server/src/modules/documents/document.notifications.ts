import prisma from "../../config/prisma.ts";
import { createNotification, createNotifications, getHrRecipientIds } from "../notifications/notification.service.ts";

/*
 * Document notifications, sent after the change has committed (wrap calls in notifySafely).
 * - Someone uploads a document for review → admin/HR (not the uploader).
 * - Admin/HR add a document to someone's profile → that person.
 * - A document is approved or rejected → its owner (not when they reviewed it themselves).
 */

type DocumentRef = {
    id: string;
    employeeId: string;
    uploadedBy: string | null;
    documentType: { name: string };
    notes?: string | null;
    status?: string;
};

const ownerOf = (employeeId: string) =>
    prisma.employee.findUnique({ where: { id: employeeId }, select: { id: true, first_name: true, last_name: true } });

export const notifyDocumentSubmitted = async (document: DocumentRef) => {
    const owner = await ownerOf(document.employeeId);
    if (!owner) return;

    const reviewers = (await getHrRecipientIds(document.uploadedBy ?? undefined)).filter((id) => id !== owner.id);
    await createNotifications(reviewers, {
        type: "DOCUMENT",
        title: "Document to review",
        message: `${owner.first_name} ${owner.last_name} uploaded their ${document.documentType.name}.`,
        link: `/documents?tab=documents&status=pending&doc=${document.id}`,
    });
};

export const notifyDocumentAddedByHr = async (document: DocumentRef) => {
    const owner = await ownerOf(document.employeeId);
    if (!owner) return;

    await createNotification({
        userId: owner.id,
        type: "DOCUMENT",
        title: "Document added to your profile",
        message: `HR added your ${document.documentType.name}.`,
        link: "/my-documents",
    });
};

export const notifyDocumentReviewed = async (document: DocumentRef, reviewerId: string) => {
    if (document.employeeId === reviewerId) return;
    const owner = await ownerOf(document.employeeId);
    if (!owner) return;

    const approved = document.status === "approved";
    await createNotification({
        userId: owner.id,
        type: "DOCUMENT",
        title: approved ? "Document approved" : "Document rejected",
        message: approved
            ? `Your ${document.documentType.name} has been approved.`
            : `Your ${document.documentType.name} was rejected${document.notes ? `: ${document.notes}` : "."} Please upload a new one.`,
        link: "/my-documents",
    });
};
