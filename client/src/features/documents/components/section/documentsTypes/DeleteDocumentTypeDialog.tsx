import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useDeleteDocumentType } from "@/features/documents/hooks/useDeleteDocumentType";
import type { DocumentType } from "@/features/documents/types/documents.types";
import { toast } from "sonner";

interface DeleteDocumentTypeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documentType: DocumentType;
}

const DeleteDocumentTypeDialog = ({
    open,
    onOpenChange,
    documentType,
}: DeleteDocumentTypeDialogProps) => {
    const deleteDocument = useDeleteDocumentType();

    const handleDelete = async () => {
        try {
            await deleteDocument.mutateAsync({ id: documentType.id });
            toast.success("Document type deleted successfully.");
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "Failed to delete document type.",
            );
            return false;
        }
    };

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            tone="danger"
            title={`Delete "${documentType.name}"?`}
            description="This document type will be permanently removed. A type that is linked to existing employee documents can't be deleted."
            confirmLabel="Delete document type"
            pendingLabel="Deleting…"
            isPending={deleteDocument.isPending}
            onConfirm={handleDelete}
        />
    );
};

export default DeleteDocumentTypeDialog;
