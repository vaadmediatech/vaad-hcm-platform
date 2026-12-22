import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ExternalLink, MoreHorizontal, PanelRight, UserX } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCanDeactivate } from "../hooks/useCanDeactivate";
import type { EmployeeListItem } from "../types/employee.types";
import DeactivateEmployeeDialog from "./DeactivateEmployeeDialog";

interface EmployeeActionsProps {
  employee: EmployeeListItem;
  onQuickView: () => void;
}

const itemClass = "cursor-pointer gap-2.5 rounded-md px-2 py-2 text-sm focus:bg-slate-100";

const EmployeeActions = ({ employee, onQuickView }: EmployeeActionsProps) => {
  const navigate = useNavigate();
  const canDeactivate = useCanDeactivate(employee);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fullName = `${employee.first_name} ${employee.last_name}`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${fullName}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-slate-100"
          >
            <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={4}
          onClick={(e) => e.stopPropagation()}
          className="w-48 rounded-lg border border-border bg-white p-1 shadow-lg ring-0"
        >
          <DropdownMenuItem className={itemClass} onSelect={onQuickView}>
            <PanelRight aria-hidden="true" className="text-muted" />
            Quick view
          </DropdownMenuItem>
          <DropdownMenuItem
            className={itemClass}
            onSelect={() => navigate(`/employees/${employee.id}`)}
          >
            <ExternalLink aria-hidden="true" className="text-muted" />
            Open full profile
          </DropdownMenuItem>

          {canDeactivate && (
            <>
              <DropdownMenuSeparator className="my-1 bg-border" />
              <DropdownMenuItem
                variant="destructive"
                className={itemClass}
                onSelect={() => setConfirmOpen(true)}
              >
                <UserX aria-hidden="true" />
                Deactivate…
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DeactivateEmployeeDialog
        employee={employee}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
      />
    </>
  );
};

export default EmployeeActions;
