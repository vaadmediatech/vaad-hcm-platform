import { TrendingUp } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ReviewEmployeeSalaryForm from "./ReviewEmployeeSalaryForm";
import type { EmployeeWithSalary } from "../../types/salary.types";

interface ReviewEmployeeSalaryModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employee: EmployeeWithSalary;
}

const ReviewEmployeeSalaryModal = ({ open, onOpenChange, employee }: ReviewEmployeeSalaryModalProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent size="lg">
            <DialogHeader icon={<TrendingUp />}>
                <DialogTitle>Review {employee.firstName}'s salary</DialogTitle>
                <DialogDescription>Set the new pay and when it takes effect. The current salary is kept in their history.</DialogDescription>
            </DialogHeader>
            {/* The form renders its own scrolling body and footer so the buttons stay pinned. */}
            <ReviewEmployeeSalaryForm
                key={employee.employeeId}
                employee={employee}
                onSuccess={() => onOpenChange(false)}
                onCancel={() => onOpenChange(false)}
            />
        </DialogContent>
    </Dialog>
);

export default ReviewEmployeeSalaryModal;
