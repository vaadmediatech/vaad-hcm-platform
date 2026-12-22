import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useUpdateDocumentTypeStatus } from "@/features/documents/hooks/useUpdateDocumentTypeStatus";
import type { DocumentType } from "@/features/documents/types/documents.types";
import { Power, PowerOff } from "lucide-react";
import { toast } from "sonner";

interface DocumentTypeStatusDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documentType: DocumentType;
}

const DocumentTypeStatusDialog = ({
    open,
    onOpenChange,
    documentType,
}: DocumentTypeStatusDialogProps) => {
    const updateStatus = useUpdateDocumentTypeStatus();

    const isActive = documentType.isActive;
    const newStatus = !isActive;

    const handleSubmit = async () => {
        try {
            await updateStatus.mutateAsync({ id: documentType.id, isActive: newStatus });
            toast.success(
                `Document type ${newStatus ? "activated" : "deactivated"} successfully.`,
            );
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to update document type status.",
            );
            return false;
        }
    };

    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            tone={isActive ? "warning" : "success"}
            icon={isActive ? <PowerOff /> : <Power />}
            title={`${isActive ? "Deactivate" : "Activate"} "${documentType.name}"?`}
            description={
                isActive
                    ? "Employees will no longer be able to submit this document type. Existing employee documents are kept."
                    : "This document type will be available for employee document submissions again."
            }
            confirmLabel={isActive ? "Deactivate" : "Activate"}
            pendingLabel={isActive ? "Deactivating…" : "Activating…"}
            isPending={updateStatus.isPending}
            onConfirm={handleSubmit}
        />
    );
};

export default DocumentTypeStatusDialog;
