import { Building2, SearchX } from "lucide-react";
import type { Department } from "../types/departments.types";
import DepartmentCard from "./DepartmentCard";

interface DepartmentListProps {
  departments: Department[];
  /** All departments before filtering, to scale headcount bars consistently. */
  allDepartments: Department[];
  isFiltered: boolean;
  onClearFilters: () => void;
}

const DepartmentList = ({ departments, allDepartments, isFiltered, onClearFilters }: DepartmentListProps) => {
  if (!departments.length) {
    const Icon = isFiltered ? SearchX : Building2;
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-4 text-sm font-semibold text-foreground">
          {isFiltered ? "No departments match" : "No departments yet"}
        </p>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          {isFiltered
            ? "Try a different search or status."
            : "Create your first department to group people for reporting and leave approvals."}
        </p>
        {isFiltered && (
          <button type="button" onClick={onClearFilters} className="mt-4 text-sm font-medium text-primary hover:underline">
            Clear filters
          </button>
        )}
      </div>
    );
  }

  const largestCount = Math.max(0, ...allDepartments.map((d) => d.employee_count ?? 0));
  const totalAssigned = allDepartments.reduce((sum, d) => sum + (d.employee_count ?? 0), 0);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {departments.map((department) => (
        <DepartmentCard
          key={department.id}
          department={department}
          largestCount={largestCount}
          totalAssigned={totalAssigned}
        />
      ))}
    </div>
  );
};

export default DepartmentList;
