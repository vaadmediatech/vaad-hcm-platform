import PersonAvatar from "@/components/common/PersonAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { roleLabels } from "@/components/layout/sidebar/sidebar.data";
import { formatShortDate, formatTenure } from "@/utils/date";
import CopyButton from "@/components/common/CopyButton";
import { ExternalLink, Mail, Phone, UserX } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useCanDeactivate } from "../hooks/useCanDeactivate";
import type { EmployeeListItem } from "../types/employee.types";
import DeactivateEmployeeDialog from "./DeactivateEmployeeDialog";

interface EmployeeQuickViewProps {
  employee: EmployeeListItem | null;
  onClose: () => void;
}

const EMPLOYMENT_TYPE: Record<string, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  intern: "Intern",
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 py-2.5">
    <dt className="shrink-0 text-sm text-muted">{label}</dt>
    <dd className="min-w-0 text-right text-sm font-medium text-foreground">{children}</dd>
  </div>
);

/*
 * Side panel with an employee's key details, opened from the directory so you
 * can scan people without leaving the list. Uses the list data only — the
 * full profile page has everything else.
 */
const QuickViewBody = ({ employee, onClose }: { employee: EmployeeListItem; onClose: () => void }) => {
  const canDeactivate = useCanDeactivate(employee);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fullName = `${employee.first_name} ${employee.last_name}`;
  const departments = employee.departments?.map((d) => d.name) ?? [];

  return (
    <>
      {/* Identity */}
      <div className="border-b border-border bg-slate-50 px-6 pb-6 pt-10">
        <div className="flex items-start gap-4">
          <PersonAvatar
            firstName={employee.first_name}
            lastName={employee.last_name}
            avatarUrl={employee.avatar_url}
            size="xl"
          />
          <div className="min-w-0 pt-1">
            <SheetTitle className="truncate text-lg font-semibold text-foreground">{fullName}</SheetTitle>
            <SheetDescription className="truncate text-sm text-muted">
              {employee.job_title || "No job title"}
            </SheetDescription>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={employee.status} />
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-border">
                {roleLabels[employee.role]}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button asChild variant="outline" className="h-9 gap-2 border-border bg-white">
            <a href={`mailto:${employee.email}`}>
              <Mail aria-hidden="true" className="h-4 w-4" /> Email
            </a>
          </Button>
          {employee.phone ? (
            <Button asChild variant="outline" className="h-9 gap-2 border-border bg-white">
              <a href={`tel:${employee.phone}`}>
                <Phone aria-hidden="true" className="h-4 w-4" /> Call
              </a>
            </Button>
          ) : (
            <Button variant="outline" disabled className="h-9 gap-2 border-border bg-white">
              <Phone aria-hidden="true" className="h-4 w-4" /> No phone
            </Button>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">Contact</h3>
          <dl className="mt-1 divide-y divide-border-light">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="sr-only">Email</dt>
              <dd className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-light" />
                <span className="truncate">{employee.email}</span>
              </dd>
              <CopyButton value={employee.email} label="email" />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="sr-only">Phone</dt>
              <dd className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-light" />
                <span className="truncate tabular-nums">{employee.phone || "Not provided"}</span>
              </dd>
              {employee.phone && <CopyButton value={employee.phone} label="phone number" />}
            </div>
          </dl>
        </section>

        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">Work</h3>
          <dl className="mt-1 divide-y divide-border-light">
            <Field label={departments.length > 1 ? "Departments" : "Department"}>
              {departments.length ? departments.join(", ") : "—"}
            </Field>
            <Field label="Manager">{employee.manager?.name ?? "—"}</Field>
            <Field label="Employment">{EMPLOYMENT_TYPE[employee.employment_type] ?? employee.employment_type}</Field>
            <Field label="Joined">
              {employee.hire_date ? (
                <>
                  {formatShortDate(employee.hire_date)}
                  <span className="block text-xs font-normal text-muted">{formatTenure(employee.hire_date)}</span>
                </>
              ) : (
                "—"
              )}
            </Field>
          </dl>
        </section>
      </div>

      {/* Footer actions */}
      <div className="flex items-center gap-2 border-t border-border px-6 py-4">
        <Button asChild className="h-9 flex-1 gap-2">
          <Link to={`/employees/${employee.id}`} onClick={onClose}>
            Open full profile <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </Link>
        </Button>
        {canDeactivate && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmOpen(true)}
            className="h-9 gap-2 border-red-200 text-destructive hover:bg-red-50 hover:text-destructive"
          >
            <UserX aria-hidden="true" className="h-4 w-4" /> Deactivate
          </Button>
        )}
      </div>

      <DeactivateEmployeeDialog
        employee={employee}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onDeactivated={onClose}
      />
    </>
  );
};

const EmployeeQuickView = ({ employee, onClose }: EmployeeQuickViewProps) => {
  return (
    <Sheet open={employee !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 bg-white p-0 sm:max-w-md"
      >
        {employee && <QuickViewBody key={employee.id} employee={employee} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
};

export default EmployeeQuickView;
