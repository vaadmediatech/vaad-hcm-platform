import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { CalendarPlus } from "lucide-react";
import PreparePayrollForm from "./PreparePayrollForm";

interface PreparePayrollModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const PreparePayrollModal = ({
    open,
    onOpenChange,
}: PreparePayrollModalProps) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent size="md">
                <DialogHeader icon={<CalendarPlus />}>
                    <DialogTitle>Prepare monthly payroll</DialogTitle>
                    <DialogDescription>
                        Select the payroll month and year to create a new payroll record.
                    </DialogDescription>
                </DialogHeader>

                <DialogBody>
                    <PreparePayrollForm onSuccess={() => onOpenChange(false)} />
                </DialogBody>
            </DialogContent>
        </Dialog>
    );
};

export default PreparePayrollModal;
