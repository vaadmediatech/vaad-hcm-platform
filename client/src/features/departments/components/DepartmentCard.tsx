import PersonAvatar from "@/components/common/PersonAvatar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { AlertTriangle, ArrowUpRight, MoreHorizontal, Pencil, Power, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useUpdateDepartment } from "../hooks/useUpdateDepartment";
import type { Department } from "../types/departments.types";
import { plural } from "../utils/departmentDisplay";
import DepartmentMonogram from "./DepartmentMonogram";
import DepartmentStatusPill from "./DepartmentStatusPill";
import EditDepartementModal from "./EditDepartementModal/EditDepartementModal";

interface DepartmentCardProps {
  department: Department;
  /** People in the largest department, to scale the headcount bar. */
  largestCount: number;
  /** All people assigned to any department, for the share of the workforce. */
  totalAssigned: number;
}

/* One department in the directory grid. The whole card opens it; the menu has quick actions. */
const DepartmentCard = ({ department, largestCount, totalAssigned }: DepartmentCardProps) => {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const { mutateAsync: updateDepartment, isPending } = useUpdateDepartment();

  const isActive = department.status === "active";
  const count = department.employee_count ?? 0;
  const barWidth = largestCount ? Math.max(4, Math.round((count / largestCount) * 100)) : 0;
  const share = totalAssigned ? Math.round((count / totalAssigned) * 100) : 0;
  const managerName = department.manager
    ? `${department.manager.first_name} ${department.manager.last_name}`
    : null;

  const setStatus = async (status: "active" | "inactive") => {
    try {
      await updateDepartment({ departmentId: department.id, payload: { status } });
      toast.success(`${department.name} is now ${status}`);
    } catch {
      toast.error(`Couldn't update ${department.name}. Please try again.`);
      return false;
    }
  };

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-2xl border bg-white p-5 transition-[box-shadow,border-color] hover:border-slate-300 hover:shadow-md focus-within:ring-2 focus-within:ring-ring",
        isActive ? "border-slate-200" : "border-dashed border-slate-300 bg-slate-50/60"
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <DepartmentMonogram id={department.id} name={department.name} size="lg" className={cn(!isActive && "opacity-60")} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-foreground">
            <Link
              to={`/departments/${department.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-2xl after:content-['']"
            >
              {department.name}
            </Link>
          </h3>
          <DepartmentStatusPill status={department.status} className="mt-1" />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for ${department.name}`}
              className="relative z-10 -mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={() => navigate(`/departments/${department.id}`)}>
              <ArrowUpRight /> Open department
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setEditOpen(true)}>
              <Pencil /> Edit details
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate(`/employees?department=${department.id}`)}>
              <Users /> View people in directory
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {isActive ? (
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDeactivate(true)}>
                <Power /> Deactivate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled={isPending} onSelect={() => void setStatus("active")}>
                <Power /> Activate
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
        {department.description?.trim() || "No description yet."}
      </p>

      {/* Lead */}
      <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5">
        {managerName ? (
          <>
            <PersonAvatar
              firstName={department.manager?.first_name}
              lastName={department.manager?.last_name}
              avatarUrl={department.manager?.avatar_url}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Manager</p>
              <p className="truncate text-sm font-medium text-foreground">{managerName}</p>
            </div>
          </>
        ) : (
          <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            No manager assigned
          </p>
        )}
      </div>

      {/* Headcount */}
      <div className="mt-auto pt-4">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-foreground">{plural(count, "person", "people")}</span>
          <span className="tabular-nums text-slate-500">{share}% of assigned staff</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div className="h-full rounded-full bg-primary" style={{ width: `${barWidth}%` }} />
        </div>
      </div>

      {editOpen && <EditDepartementModal open={editOpen} onOpenChange={setEditOpen} department={department} />}

      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        tone="warning"
        title={`Deactivate ${department.name}?`}
        description="It stays in records and reports, but can no longer be chosen for new assignments. You can activate it again at any time."
        confirmLabel="Deactivate"
        pendingLabel="Deactivating…"
        onConfirm={() => setStatus("inactive")}
      />
    </article>
  );
};

export default DepartmentCard;
