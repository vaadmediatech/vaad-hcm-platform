import { Wallet } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ReviewEmployeeSalaryForm from "./ReviewEmployeeSalaryForm";
import type { EmployeeWithSalary } from "../../types/salary.types";

interface ReviewEmployeeSalaryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: EmployeeWithSalary;
}

const ReviewEmployeeSalaryModal = ({
  open,
  onOpenChange,
  employee,
}: ReviewEmployeeSalaryModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader icon={<Wallet />}>
          <DialogTitle>Review employee salary</DialogTitle>
          <DialogDescription>
            Review and update the employee's salary structure and
            compensation details.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>

          <ReviewEmployeeSalaryForm
          key={employee.employeeId}
          employee={employee}
          onSuccess={() => onOpenChange(false)}
        />

        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewEmployeeSalaryModal;
