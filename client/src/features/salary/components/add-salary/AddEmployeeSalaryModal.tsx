import { Wallet } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AddEmployeeSalaryForm from "./AddEmployeeSalaryForm";
import type { EmployeeWithSalary } from "../../types/salary.types";

interface AddEmployeeSalaryModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    employee?: EmployeeWithSalary;
}

const AddEmployeeSalaryModal = ({ open, onOpenChange, employee }: AddEmployeeSalaryModalProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent size="lg">
            <DialogHeader icon={<Wallet />}>
                <DialogTitle>{employee ? `Set ${employee.firstName}'s salary` : "Add a salary"}</DialogTitle>
                <DialogDescription>The base salary, PAYE and the date it starts. Extra earnings come next.</DialogDescription>
            </DialogHeader>
            {/* The form renders its own scrolling body and footer so the buttons stay pinned. */}
            <AddEmployeeSalaryForm
                key={employee?.employeeId ?? "new-employee"}
                employee={employee}
                onSuccess={() => onOpenChange(false)}
                onCancel={() => onOpenChange(false)}
            />
        </DialogContent>
    </Dialog>
);

export default AddEmployeeSalaryModal;
