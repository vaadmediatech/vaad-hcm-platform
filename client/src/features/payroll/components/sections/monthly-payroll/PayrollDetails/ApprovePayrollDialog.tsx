import ConfirmDialog from "@/components/common/ConfirmDialog";
import { ArrowRight, ShieldCheck } from "lucide-react";

type ApprovePayrollDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isApproving: boolean;
    canConfirm: boolean;
};

/* The parent closes the dialog once the approval request succeeds. */
export default function ApprovePayrollDialog({
    open,
    onOpenChange,
    onConfirm,
    isApproving,
    canConfirm,
}: ApprovePayrollDialogProps) {
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            tone="primary"
            icon={<ShieldCheck />}
            title="Approve payroll?"
            description="Confirm management approval for this reviewed payroll."
            confirmLabel="Approve payroll"
            pendingLabel="Approving…"
            isPending={isApproving}
            confirmDisabled={!canConfirm}
            onConfirm={() => {
                onConfirm();
                return false;
            }}
        >
            <div className="flex items-start gap-3 rounded-xl border border-border bg-slate-50 px-4 py-3">
                <ArrowRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                    <p className="text-sm font-medium text-foreground">Next step · Finance processing</p>
                    <p className="mt-0.5 text-sm leading-5 text-muted">
                        Finance can confirm payment once the payroll is approved.
                    </p>
                </div>
            </div>
        </ConfirmDialog>
    );
}
