import ConfirmDialog from "@/components/common/ConfirmDialog";
import { BadgeCheck } from "lucide-react";

type ProcessPayrollDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isProcessing: boolean;
    canConfirm: boolean;
};

/* The parent closes the dialog once the payment confirmation succeeds. */
export default function ProcessPayrollDialog({
    open,
    onOpenChange,
    onConfirm,
    isProcessing,
    canConfirm,
}: ProcessPayrollDialogProps) {
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            tone="success"
            icon={<BadgeCheck />}
            title="Confirm payroll payment?"
            description="Confirm that Finance has paid the employees in this payroll. This records the payment and marks the payroll as processed."
            confirmLabel="Confirm payment"
            pendingLabel="Processing…"
            isPending={isProcessing}
            confirmDisabled={!canConfirm}
            onConfirm={() => {
                onConfirm();
                return false;
            }}
        />
    );
}
