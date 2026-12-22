import axios from "axios";
import {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  Link2,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import CopyButton from "@/components/common/CopyButton";
import PersonAvatar from "@/components/common/PersonAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { formatShortDate, formatTenure } from "@/utils/date";

import {
  EMPLOYEE_ROLE_LABELS,
  EMPLOYEE_STATUS_META,
  EMPLOYEE_STATUS_ORDER,
  EMPLOYMENT_TYPE_LABELS,
  EMPLOYMENT_TYPE_BADGE,
  isFixedTerm,
} from "../constants/employeeProfile";
import { useDeactivateEmployee } from "../hooks/useDeactivateEmployee";
import { useUpdateEmployee } from "../hooks/useUpdateEmployee";
import type { Employee, EmployeeStatus } from "../types/employee.types";
import EmployeeExitDialog, { type EmployeeExitStatus } from "./EmployeeDetailsTab/EmployeeExitDialog";

interface EmployeeDetailsHeaderProps {
  employee: Employee;
  onEdit: () => void;
  isMyProfile?: boolean;
}

const exitStatuses: EmployeeExitStatus[] = ["resigned", "terminated", "dismissed"];

const errorMessage = (error: unknown) =>
  axios.isAxiosError(error) ? (error.response?.data?.message as string | undefined) : undefined;

/* ---------- Small pieces ---------- */

const StatusPill = ({ status, interactive = false }: { status: EmployeeStatus; interactive?: boolean }) => {
  const meta = EMPLOYEE_STATUS_META[status] ?? EMPLOYEE_STATUS_META.inactive;
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        meta.pill
      )}
    >
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
      {interactive && <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 opacity-70" />}
    </span>
  );
};

const Fact = ({
  icon: Icon,
  label,
  children,
  hint,
}: {
  icon: typeof Building2;
  label: string;
  children: React.ReactNode;
  hint?: string;
}) => (
  <div className="flex min-w-0 items-start gap-3 px-5 py-4">
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-muted ring-1 ring-border"
    >
      <Icon className="h-4 w-4" />
    </span>
    <div className="min-w-0">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-0.5 truncate text-sm font-medium text-foreground">{children}</div>
      {hint && <p className="mt-0.5 text-xs text-muted-light">{hint}</p>}
    </div>
  </div>
);

const contactChip =
  "inline-flex h-8 max-w-full items-center gap-2 rounded-lg border border-border bg-white px-3 text-sm text-foreground transition-colors hover:border-primary/30 hover:bg-primary-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/* ---------- Header ---------- */

const EmployeeDetailsHeader = ({ employee, onEdit, isMyProfile = false }: EmployeeDetailsHeaderProps) => {
  const role = useAuthStore((state) => state.user?.role);
  const viewerId = useAuthStore((state) => state.user?.id);
  const canManage = role === "admin" || role === "hr";
  const canEdit = isMyProfile || canManage;
  // HR cannot change their own status; admins can.
  const canChangeStatus = canManage && !isMyProfile && (role === "admin" || viewerId !== employee.id);

  // Shows the chosen status immediately; falls back to the server value once it changes.
  const [override, setOverride] = useState<{ from: EmployeeStatus; to: EmployeeStatus } | null>(null);
  const serverStatus = employee.employment.status;
  const status = override && override.from === serverStatus ? override.to : serverStatus;

  const [showExitDialog, setShowExitDialog] = useState(false);
  const [exitStatus, setExitStatus] = useState<EmployeeExitStatus>("terminated");

  const { mutateAsync: updateEmployee, isPending: isUpdating } = useUpdateEmployee();
  const { mutateAsync: deactivate, isPending: isDeactivating } = useDeactivateEmployee();
  const busy = isUpdating || isDeactivating;

  const { personal, employment } = employee;
  const departments = employment.departments?.map((department) => department.name).join(", ");
  const location = [personal.city, personal.state_of_residence].filter(Boolean).join(", ");

  const handleStatusChange = async (value: string) => {
    const next = value as EmployeeStatus;
    if (next === status) return;

    if (exitStatuses.includes(next as EmployeeExitStatus)) {
      setExitStatus(next as EmployeeExitStatus);
      setShowExitDialog(true);
      return;
    }

    try {
      if (next === "inactive") await deactivate(employee.id);
      else await updateEmployee({ employeeId: employee.id, payload: { status: next } });

      setOverride({ from: serverStatus, to: next });
      toast.success(`${employee.full_name} is now ${EMPLOYEE_STATUS_META[next].label.toLowerCase()}`);
    } catch (error) {
      toast.error(errorMessage(error) || "Failed to update employee status");
    }
  };

  const handleEmployeeExit = async (exitDate: string) => {
    try {
      await updateEmployee({
        employeeId: employee.id,
        payload: { status: exitStatus, date_exited: exitDate },
      });

      setOverride({ from: serverStatus, to: exitStatus });
      setShowExitDialog(false);

      const actionLabels: Record<EmployeeExitStatus, string> = {
        resigned: "recorded as resigned",
        terminated: "terminated",
        dismissed: "dismissed",
      };
      toast.success(`${employee.full_name} has been ${actionLabels[exitStatus]}`);
    } catch (error) {
      toast.error(errorMessage(error) || "Failed to update employee status");
    }
  };

  const copyProfileLink = () => {
    void navigator.clipboard
      ?.writeText(`${window.location.origin}/employees/${employee.id}`)
      .then(() => toast.success("Profile link copied"));
  };

  return (
    <section
      aria-label={`${employee.full_name} profile`}
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs"
    >
      {/* Cover band */}
      <div
        aria-hidden="true"
        className="relative h-24 bg-linear-to-r from-[#0b5f86] via-primary to-sky-500 sm:h-28"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.18)_1px,transparent_0)] bg-size-[18px_18px]" />
      </div>

      <div className="px-5 sm:px-8">
        {/* Avatar + actions */}
        <div className="flex items-end justify-between gap-4">
          <PersonAvatar
            firstName={personal.first_name}
            lastName={personal.last_name}
            avatarUrl={employee.avatar_url}
            size="2xl"
            className="relative z-10 -mt-12 shadow-md ring-4 ring-white"
          />

          <div className="flex flex-wrap items-center justify-end gap-2 pt-4">
            {canChangeStatus ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={busy}
                  aria-label={`Status: ${EMPLOYEE_STATUS_META[status].label}. Change status`}
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                >
                  <StatusPill status={status} interactive />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 bg-white">
                  <DropdownMenuLabel className="text-xs text-muted">Employment status</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={status} onValueChange={(value) => void handleStatusChange(value)}>
                    {EMPLOYEE_STATUS_ORDER.map((value) => (
                      <DropdownMenuRadioItem key={value} value={value} className="gap-2">
                        <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", EMPLOYEE_STATUS_META[value].dot)} />
                        {EMPLOYEE_STATUS_META[value].label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <StatusPill status={status} />
            )}

            {canEdit && (
              <Button variant="outline" size="lg" className="px-3.5" onClick={onEdit}>
                <Pencil aria-hidden="true" />
                {isMyProfile ? "Edit profile" : "Edit"}
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-lg" aria-label="More actions">
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 bg-white">
                <DropdownMenuItem asChild>
                  <a href={`mailto:${personal.email}`}>
                    <Mail aria-hidden="true" />
                    Send email
                  </a>
                </DropdownMenuItem>
                {personal.phone && (
                  <DropdownMenuItem asChild>
                    <a href={`tel:${personal.phone}`}>
                      <Phone aria-hidden="true" />
                      Call
                    </a>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={copyProfileLink}>
                  <Link2 aria-hidden="true" />
                  Copy profile link
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Identity */}
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{employee.full_name}</h1>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
              {EMPLOYEE_ROLE_LABELS[employment.role] ?? employment.role}
            </span>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-xs font-medium",
                EMPLOYMENT_TYPE_BADGE[employment.employment_type] ?? EMPLOYMENT_TYPE_BADGE["full-time"]
              )}
            >
              {EMPLOYMENT_TYPE_LABELS[employment.employment_type] ?? employment.employment_type}
            </span>
          </div>

          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span className="font-medium text-foreground">
              {employment.job_title || "No job title"}
            </span>
            {departments && (
              <>
                <span aria-hidden="true" className="text-muted-light">·</span>
                <span>{departments}</span>
              </>
            )}
            {employee.employee_code && (
              <>
                <span aria-hidden="true" className="text-muted-light">·</span>
                <span className="inline-flex items-center tabular-nums">
                  {employee.employee_code}
                  <CopyButton value={employee.employee_code} label="employee ID" className="h-6 w-6" />
                </span>
              </>
            )}
          </p>

          {/* Contact */}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`mailto:${personal.email}`} className={contactChip} title="Send email">
              <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" />
              <span className="truncate">{personal.email}</span>
            </a>
            {personal.phone && (
              <a href={`tel:${personal.phone}`} className={contactChip} title="Call">
                <Phone aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" />
                <span className="tabular-nums">{personal.phone}</span>
              </a>
            )}
            {location && (
              <span className={cn(contactChip, "hover:border-border hover:bg-white")}>
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" />
                {location}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Facts strip */}
      <div className="mt-6 grid grid-cols-1 divide-y divide-border-light border-t border-border-light bg-slate-50/50 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        <Fact icon={Building2} label="Department">
          {departments || <span className="text-muted-light">Unassigned</span>}
        </Fact>
        <Fact icon={UserRound} label="Reports to">
          {employment.manager ? (
            canManage ? (
              <Link
                to={`/employees/${employment.manager.id}`}
                className="rounded text-primary hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {employment.manager.name}
              </Link>
            ) : (
              employment.manager.name
            )
          ) : (
            <span className="text-muted-light">No manager</span>
          )}
        </Fact>
        <Fact
          icon={CalendarDays}
          label="Joined"
          hint={employment.hire_date ? formatTenure(employment.hire_date) : undefined}
        >
          {employment.hire_date ? formatShortDate(employment.hire_date) : <span className="text-muted-light">Not set</span>}
        </Fact>
        <Fact
          icon={BriefcaseBusiness}
          label="Employment type"
          hint={
            isFixedTerm(employment.employment_type) && employment.contract_end_date
              ? `Ends ${formatShortDate(employment.contract_end_date)}`
              : undefined
          }
        >
          {EMPLOYMENT_TYPE_LABELS[employment.employment_type] ?? employment.employment_type}
        </Fact>
      </div>

      <EmployeeExitDialog
        open={showExitDialog}
        employeeName={employee.full_name}
        status={exitStatus}
        onOpenChange={setShowExitDialog}
        onConfirm={handleEmployeeExit}
        isPending={isUpdating}
      />
    </section>
  );
};

export default EmployeeDetailsHeader;
