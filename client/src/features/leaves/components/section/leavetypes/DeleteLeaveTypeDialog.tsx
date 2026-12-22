import axios from "axios";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import ConfirmDialog from "@/components/common/ConfirmDialog";
import type { LeaveType } from "@/features/leaves/types/leave.types";
import { useDeleteLeaveType } from "@/features/leaves/hooks/useDeleteLeaveTypes";

interface DeleteLeaveTypeDialogProps {
    leaveType: LeaveType;
}

const DeleteLeaveTypeDialog = ({ leaveType }: DeleteLeaveTypeDialogProps) => {
    const { mutateAsync: deleteLeaveType, isPending: isDeleting } = useDeleteLeaveType();

    const handleDelete = async () => {
        try {
            await deleteLeaveType({ id: leaveType.id });
            toast.success("Leave type deleted successfully.");
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const response = error.response?.data;

                if (response?.code === "LEAVE_TYPE_IN_USE") {
                    toast.error(
                        response.message ||
                            "This leave type cannot be deleted because it is being used by leave requests."
                    );
                } else {
                    toast.error(response?.message || "Failed to delete leave type.");
                }
            } else {
                toast.error("Something went wrong. Please try again.");
            }
            return false;
        }
    };

    return (
        <ConfirmDialog
            trigger={
                <button
                    type="button"
                    title="Delete leave type"
                    aria-label="Delete leave type"
                    className="inline-flex cursor-pointer items-center rounded text-red-600 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <Trash2 size={15} />
                </button>
            }
            tone="danger"
            title={`Delete "${leaveType.name}"?`}
            description="This action is permanent. If the leave type can be deleted, its leave balances are deleted too. A type used by leave requests can't be deleted."
            confirmLabel="Delete leave type"
            pendingLabel="Deleting…"
            isPending={isDeleting}
            onConfirm={handleDelete}
        />
    );
};

export default DeleteLeaveTypeDialog;
