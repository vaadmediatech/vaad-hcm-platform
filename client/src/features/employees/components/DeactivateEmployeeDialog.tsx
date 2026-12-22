import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useDeactivateEmployee } from "@/features/employees/hooks/useDeactivateEmployee";
import { UserX } from "lucide-react";
import { toast } from "sonner";
import type { EmployeeListItem } from "../types/employee.types";

interface DeactivateEmployeeDialogProps {
  employee: EmployeeListItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeactivated?: () => void;
}

/* Confirmation before deactivating; stays open until the request settles. */
const DeactivateEmployeeDialog = ({
  employee,
  open,
  onOpenChange,
  onDeactivated,
}: DeactivateEmployeeDialogProps) => {
  const { mutateAsync: deactivate, isPending } = useDeactivateEmployee();
  const fullName = `${employee.first_name} ${employee.last_name}`;

  const handleDeactivate = async () => {
    try {
      await deactivate(employee.id);
      toast.success(`${fullName} has been deactivated`);
      onDeactivated?.();
    } catch {
      toast.error(`Couldn't deactivate ${fullName}. Please try again.`);
      return false;
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="danger"
      icon={<UserX />}
      title={`Deactivate ${fullName}?`}
      description="They will lose access to VAAD HCM immediately and be signed out. Their records are kept, and their status can be changed again later from their profile."
      confirmLabel="Deactivate"
      pendingLabel="Deactivating…"
      isPending={isPending}
      onConfirm={handleDeactivate}
    />
  );
};

export default DeactivateEmployeeDialog;
