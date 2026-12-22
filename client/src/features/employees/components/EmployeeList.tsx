import PersonAvatar from "@/components/common/PersonAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import EmploymentTypeBadge from "./EmploymentTypeBadge";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/utils/date";
import { Mail, Phone } from "lucide-react";
import type { EmployeeListItem } from "../types/employee.types";
import EmployeeActions from "./EmployeeActions";

interface EmployeeListProps {
  employees: EmployeeListItem[];
  isLoading?: boolean;
  skeletonRows?: number;
  onSelect: (employee: EmployeeListItem) => void;
  selectedId?: string;
}

/*
 * A table-like list built on CSS grid instead of <table>, so it never needs
 * horizontal scrolling. Columns fold into the person cell as width shrinks:
 *   base: Person · Status · ⋯           (department moves under the name)
 *   md:   + Department
 *   lg:   + Contact
 *   xl:   + Manager · Joined
 * Header and rows share GRID so columns always line up.
 */
const GRID = cn(
  "grid items-center gap-x-4",
  "grid-cols-[minmax(0,1fr)_auto_2rem]",
  "md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_6.5rem_2rem]",
  "lg:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_6.5rem_2rem]",
  "xl:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_5.5rem_6.5rem_2rem]"
);

const Dash = () => (
  <span className="text-muted-light">
    —<span className="sr-only">None</span>
  </span>
);

const EmployeeList = ({ employees, isLoading, skeletonRows = 8, onSelect, selectedId }: EmployeeListProps) => {
  return (
    <div role="table" aria-label="Employees" aria-busy={isLoading || undefined}>
      {/* Header */}
      <div role="rowgroup" className="sticky top-0 z-10 border-b border-border bg-slate-50/95 backdrop-blur">
        <div role="row" className={cn(GRID, "px-4 py-2.5 text-xs font-semibold text-muted")}>
          <span role="columnheader">Employee</span>
          <span role="columnheader" className="hidden md:block">Department</span>
          <span role="columnheader" className="hidden lg:block">Contact</span>
          <span role="columnheader" className="hidden xl:block">Manager</span>
          <span role="columnheader" className="hidden xl:block">Joined</span>
          <span role="columnheader">Status</span>
          <span role="columnheader"><span className="sr-only">Actions</span></span>
        </div>
      </div>

      <div role="rowgroup" className="divide-y divide-border-light">
        {isLoading
          ? Array.from({ length: skeletonRows }).map((_, index) => (
              <div key={index} aria-hidden="true" className={cn(GRID, "animate-pulse px-4 py-3")}>
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-slate-100" />
                  <div className="w-full space-y-2">
                    <div className="h-3 w-2/3 rounded bg-slate-100" />
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="hidden h-5 w-3/4 rounded bg-slate-100 md:block" />
                <div className="hidden h-3 w-4/5 rounded bg-slate-100 lg:block" />
                <div className="hidden h-3 w-2/3 rounded bg-slate-100 xl:block" />
                <div className="hidden h-3 w-16 rounded bg-slate-100 xl:block" />
                <div className="h-5 w-20 rounded-full bg-slate-100" />
                <div className="h-8 w-8 rounded-md bg-slate-100" />
              </div>
            ))
          : employees.map((employee) => {
              const fullName = `${employee.first_name} ${employee.last_name}`;
              const [firstDept, ...otherDepts] = employee.departments ?? [];
              const deptNames = employee.departments?.map((d) => d.name).join(", ");
              const selected = employee.id === selectedId;

              return (
                <div
                  key={employee.id}
                  role="row"
                  onClick={() => onSelect(employee)}
                  className={cn(
                    GRID,
                    "group relative cursor-pointer px-4 py-3 transition-colors",
                    selected ? "bg-primary-light/60" : "hover:bg-slate-50"
                  )}
                >
                  {selected && (
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.75 bg-primary" />
                  )}

                  {/* Person */}
                  <div role="cell" className="flex min-w-0 items-center gap-3">
                    <PersonAvatar
                      firstName={employee.first_name}
                      lastName={employee.last_name}
                      avatarUrl={employee.avatar_url}
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(employee);
                        }}
                        className="block max-w-full truncate rounded text-left text-sm font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {fullName}
                      </button>
                      <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted">
                        <EmploymentTypeBadge type={employee.employment_type} />
                        <span className="truncate">
                          {employee.job_title || "No job title"}
                        {/* Department folds in here below md */}
                        {deptNames && <span className="md:hidden"> · {deptNames}</span>}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Department */}
                  <div role="cell" className="hidden min-w-0 md:block">
                    {firstDept ? (
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          title={firstDept.name}
                          className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                        >
                          {firstDept.name}
                        </span>
                        {otherDepts.length > 0 && (
                          <span
                            title={otherDepts.map((d) => d.name).join(", ")}
                            className="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted ring-1 ring-border"
                          >
                            +{otherDepts.length}
                          </span>
                        )}
                      </div>
                    ) : (
                      <Dash />
                    )}
                  </div>

                  {/* Contact */}
                  <div role="cell" className="hidden min-w-0 lg:block">
                    <a
                      href={`mailto:${employee.email}`}
                      onClick={(e) => e.stopPropagation()}
                      title={employee.email}
                      className="flex min-w-0 items-center gap-1.5 rounded text-sm text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-light" />
                      <span className="truncate">{employee.email}</span>
                    </a>
                    {employee.phone && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <Phone aria-hidden="true" className="h-3 w-3 shrink-0 text-muted-light" />
                        <span className="truncate tabular-nums">{employee.phone}</span>
                      </p>
                    )}
                  </div>

                  {/* Manager */}
                  <div role="cell" className="hidden min-w-0 truncate text-sm text-foreground xl:block">
                    {employee.manager?.name ?? <Dash />}
                  </div>

                  {/* Joined */}
                  <div role="cell" className="hidden text-sm tabular-nums text-muted xl:block">
                    {employee.hire_date ? formatShortDate(employee.hire_date) : <Dash />}
                  </div>

                  {/* Status */}
                  <div role="cell">
                    <StatusBadge status={employee.status} />
                  </div>

                  {/* Actions */}
                  <div role="cell" className="flex justify-end">
                    <EmployeeActions employee={employee} onQuickView={() => onSelect(employee)} />
                  </div>
                </div>
              );
            })}
      </div>
    </div>
  );
};

export default EmployeeList;
