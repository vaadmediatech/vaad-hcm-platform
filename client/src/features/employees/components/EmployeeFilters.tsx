import { LayoutGrid, List, Search, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EMPLOYMENT_TYPE_OPTIONS } from "@/features/employees/constants/employeeProfile";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import type { DirectoryView } from "@/store/ui.store";

interface EmployeeFiltersProps {
  search: string;
  onSearch: (value: string) => void;
  department: string;
  onDepartmentChange: (value: string) => void;
  employmentType: string;
  onEmploymentTypeChange: (value: string) => void;
  view: DirectoryView;
  onViewChange: (view: DirectoryView) => void;
  hasActiveFilters: boolean;
  onClear: () => void;
  total: number;
  isFetching: boolean;
}

const VIEWS: { value: DirectoryView; label: string; icon: typeof List }[] = [
  { value: "list", label: "List view", icon: List },
  { value: "cards", label: "Card view", icon: LayoutGrid },
];

/* Directory toolbar: search, department, employment type, layout toggle and result count. Wraps; never scrolls. */
const EmployeeFilters = ({
  search,
  onSearch,
  department,
  onDepartmentChange,
  employmentType,
  onEmploymentTypeChange,
  view,
  onViewChange,
  hasActiveFilters,
  onClear,
  total,
  isFetching,
}: EmployeeFiltersProps) => {
  const role = useAuthStore((state) => state.user?.role);
  // Managers can't list departments (admin/hr only); their list is already scoped to reports.
  const canFilterDepartment = role === "admin" || role === "hr";
  const { data: departments, isLoading: departmentsLoading } = useDepartments({
    enabled: canFilterDepartment,
  });

  return (
    <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      {/* Search */}
      <div className="relative min-w-0 flex-1">
        <label htmlFor="employee-search" className="sr-only">
          Search employees
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-light"
        />
        <input
          id="employee-search"
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search by name, email or employee ID"
          autoComplete="off"
          className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-9 text-sm text-foreground placeholder:text-muted-light transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearch("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted-light hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {canFilterDepartment && (
          <Select value={department} onValueChange={onDepartmentChange}>
            <SelectTrigger
              aria-label="Filter by department"
              className="h-9 w-full border border-border bg-surface text-sm shadow-none sm:w-52"
            >
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={4} className="max-h-72 border border-border bg-white">
              <SelectItem value="all">All departments</SelectItem>
              {departmentsLoading ? (
                <SelectItem value="loading" disabled>
                  Loading departments…
                </SelectItem>
              ) : (
                departments?.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        )}

        <Select value={employmentType} onValueChange={onEmploymentTypeChange}>
          <SelectTrigger
            aria-label="Filter by employment type"
            className="h-9 w-full border border-border bg-surface text-sm shadow-none sm:w-40"
          >
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent position="popper" sideOffset={4} className="border border-border bg-white">
            <SelectItem value="all">All types</SelectItem>
            {EMPLOYMENT_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="h-9 rounded-lg px-2.5 text-sm font-medium text-primary hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear filters
          </button>
        )}

        <p aria-live="polite" className="whitespace-nowrap text-sm tabular-nums text-muted">
          {isFetching
            ? "Updating…"
            : `${total.toLocaleString("en-US")} ${total === 1 ? "person" : "people"}`}
        </p>

        {/* Layout toggle */}
        <div
          role="group"
          aria-label="Layout"
          className="ml-auto flex rounded-lg border border-border bg-slate-50 p-0.5"
        >
          {VIEWS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-label={label}
              aria-pressed={view === value}
              title={label}
              onClick={() => onViewChange(value)}
              className={cn(
                "flex h-7 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === value
                  ? "bg-surface text-foreground shadow-xs ring-1 ring-border"
                  : "text-muted hover:text-foreground"
              )}
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EmployeeFilters;
