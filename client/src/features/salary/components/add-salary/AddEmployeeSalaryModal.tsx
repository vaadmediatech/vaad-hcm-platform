import { Wallet } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AddEmployeeSalaryForm from "./AddEmployeeSalaryForm";
import type { EmployeeWithSalary } from "../../types/salary.types";

interface AddEmployeeSalaryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee?: EmployeeWithSalary;
}

const AddEmployeeSalaryModal = ({
  open,
  onOpenChange,
  employee,
}: AddEmployeeSalaryModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader icon={<Wallet />}>
          <DialogTitle>Add employee salary</DialogTitle>
          <DialogDescription>
            Set up an employee's salary structure and compensation details.
          </DialogDescription>
        </DialogHeader>

        <DialogBody>

          <AddEmployeeSalaryForm
          key={employee?.employeeId ?? "new-employee"}
          employee={employee}
          onSuccess={() => onOpenChange(false)}
        />

        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};

export default AddEmployeeSalaryModal;