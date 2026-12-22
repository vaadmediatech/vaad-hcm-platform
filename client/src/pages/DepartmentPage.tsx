import DepartmentList from "@/features/departments/components/DepartmentList";
import DepartmentModalForm from "@/features/departments/components/DepartmentModalForm";
import DepartmentSummary from "@/features/departments/components/DepartmentSummary";
import DepartmentToolBar, {
  type DepartmentSort,
  type DepartmentStatusFilter,
} from "@/features/departments/components/DepartmentToolBar";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";
import { useSearchParams } from "react-router-dom";

const STATUSES: DepartmentStatusFilter[] = ["all", "active", "inactive"];
const SORTS: DepartmentSort[] = ["name", "size", "recent"];

/*
 * Departments directory: headline numbers, then a searchable, filterable grid.
 * Search, status and sort live in the URL (?q=&status=&sort=) so views can be shared.
 */
const DepartmentPage = () => {
  const { data: departments = [], isLoading, isError, refetch } = useDepartments();
  const [params, setParams] = useSearchParams();

  const search = params.get("q") ?? "";
  const status = (STATUSES.find((s) => s === params.get("status")) ?? "all") as DepartmentStatusFilter;
  const sort = (SORTS.find((s) => s === params.get("sort")) ?? "name") as DepartmentSort;

  const update = (next: Record<string, string | null>) => {
    setParams(
      (prev) => {
        const copy = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(next)) {
          if (value) copy.set(key, value);
          else copy.delete(key);
        }
        return copy;
      },
      { replace: true }
    );
  };

  const term = search.trim().toLowerCase();
  const matchesSearch = departments.filter((d) => {
    if (!term) return true;
    const manager = d.manager ? `${d.manager.first_name} ${d.manager.last_name}` : "";
    return [d.name, d.description ?? "", manager].some((value) => value.toLowerCase().includes(term));
  });

  const counts = {
    all: matchesSearch.length,
    active: matchesSearch.filter((d) => d.status === "active").length,
    inactive: matchesSearch.filter((d) => d.status === "inactive").length,
  };

  const visible = matchesSearch
    .filter((d) => status === "all" || d.status === status)
    .sort((a, b) => {
      if (sort === "size") return (b.employee_count ?? 0) - (a.employee_count ?? 0) || a.name.localeCompare(b.name);
      if (sort === "recent") return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      return a.name.localeCompare(b.name);
    });

  const isFiltered = term !== "" || status !== "all";

  return (
    <div className="min-w-0 space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Departments</h1>
          <p className="mt-1 text-sm text-slate-500">
            How your organisation is structured: who leads each team and how many people are in it.
          </p>
        </div>
        <DepartmentModalForm />
      </header>

      {isError ? (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            We couldn't load departments.
          </span>
          <button type="button" onClick={() => void refetch()} className="font-medium underline-offset-2 hover:underline">
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[98px] rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        </>
      ) : (
        <>
          <DepartmentSummary departments={departments} />

          <section aria-label="Department directory" className="space-y-4">
            <DepartmentToolBar
              search={search}
              onSearchChange={(value) => update({ q: value || null })}
              status={status}
              onStatusChange={(value) => update({ status: value === "all" ? null : value })}
              counts={counts}
              sort={sort}
              onSortChange={(value) => update({ sort: value === "name" ? null : value })}
            />

            <DepartmentList
              departments={visible}
              allDepartments={departments}
              isFiltered={isFiltered}
              onClearFilters={() => update({ q: null, status: null })}
            />
          </section>
        </>
      )}
    </div>
  );
};

export default DepartmentPage;
