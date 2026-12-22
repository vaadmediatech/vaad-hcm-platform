import ConfirmDialog from "@/components/common/ConfirmDialog";
import { AlertCircle, Calculator } from "lucide-react";

type CalculatePayrollDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isCalculating: boolean;
    errorMessage?: string | undefined;
};

/* The parent closes the dialog once the calculation succeeds. */
export default function CalculatePayrollDialog({
    open,
    onOpenChange,
    onConfirm,
    isCalculating,
    errorMessage,
}: CalculatePayrollDialogProps) {
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            tone="primary"
            icon={<Calculator />}
            title="Calculate payroll?"
            description="This calculates employee pay, deductions and totals for the selected payroll period."
            confirmLabel="Calculate payroll"
            pendingLabel="Calculating…"
            isPending={isCalculating}
            onConfirm={() => {
                onConfirm();
                return false;
            }}
        >
            {errorMessage && (
                <p
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                >
                    <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    {errorMessage}
                </p>
            )}
        </ConfirmDialog>
    );
}
