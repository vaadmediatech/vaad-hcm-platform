import { AlertCircle, SearchX, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "@/features/employees/constants/employeeTable";
import EmployeeCardGrid from "@/features/employees/components/EmployeeCardGrid";
import EmployeeFilters from "@/features/employees/components/EmployeeFilters";
import EmployeeList from "@/features/employees/components/EmployeeList";
import EmployeeQuickView from "@/features/employees/components/EmployeeQuickView";
import EmployeeStatusTabs from "@/features/employees/components/EmployeeStatusTabs";
import EmployeeTablePagination from "@/features/employees/components/EmployeeTablePagination";
import EmployeeToolbar from "@/features/employees/components/EmployeeToolbar";
import { useEmployee } from "@/features/employees/hooks/useEmployee";
import { useEmployeeStatusCounts } from "@/features/employees/hooks/useEmployeeStatusCounts";
import type { EmployeeListItem, EmploymentType } from "@/features/employees/types/employee.types";
import { EMPLOYMENT_TYPE_OPTIONS } from "@/features/employees/constants/employeeProfile";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useUIStore } from "@/store/ui.store";

/*
 * Employee directory.
 * - Status tabs with live counts, search and department filter.
 * - List view (table-like, never scrolls sideways) or card view; choice is remembered.
 * - Clicking a person opens a quick-view side panel; the full profile is one click away.
 * Filters, page and page size live in the URL (?q=&department=&type=&status=&page=&size=)
 * so a view can be shared, bookmarked, and survives back/forward.
 */
const EmployeePage = () => {
  const [params, setParams] = useSearchParams();
  const view = useUIStore((state) => state.directoryView);
  const setView = useUIStore((state) => state.setDirectoryView);
  const [selected, setSelected] = useState<EmployeeListItem | null>(null);

  const department = params.get("department") ?? "all";
  const status = params.get("status") ?? "all";
  const typeParam = params.get("type");
  const employmentType = EMPLOYMENT_TYPE_OPTIONS.some((option) => option.value === typeParam)
    ? (typeParam as EmploymentType)
    : undefined;
  const page = Math.max(1, Number(params.get("page")) || 1);
  const sizeParam = Number(params.get("size"));
  const pageSize = (PAGE_SIZES as readonly number[]).includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;

  // Search input is local for instant typing; the URL and query follow after a pause.
  const [searchInput, setSearchInput] = useState(params.get("q") ?? "");
  const search = useDebouncedValue(searchInput.trim(), 300);

  const update = (changes: Record<string, string | number | null>, resetPage = true) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(changes).forEach(([key, value]) => {
          const isDefault =
            value === null ||
            value === "" ||
            value === "all" ||
            (key === "page" && value === 1) ||
            (key === "size" && value === DEFAULT_PAGE_SIZE);
          if (isDefault) next.delete(key);
          else next.set(key, String(value));
        });
        if (resetPage) next.delete("page");
        return next;
      },
      { replace: true }
    );
  };

  // Push the debounced search into the URL.
  useEffect(() => {
    if ((params.get("q") ?? "") !== search) update({ q: search });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced value
  }, [search]);

  // Pull in a search that arrives via the URL while the page is open
  // (e.g. "See all people" from the header search).
  const urlQuery = params.get("q") ?? "";
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    if (urlQuery !== search) setSearchInput(urlQuery);
  }

  const filters = { search, department, status, employment_type: employmentType };
  const counts = useEmployeeStatusCounts({ search, department, employment_type: employmentType });

  const { data, isError, isLoading, isFetching, refetch } = useEmployee({
    ...filters,
    page,
    limit: pageSize,
  });

  const employees = data?.data ?? [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const hasActiveFilters =
    search !== "" || department !== "all" || status !== "all" || employmentType !== undefined;

  const clearFilters = () => {
    setSearchInput("");
    update({ q: null, department: null, status: null, type: null });
  };

  // If filters shrink the result below the current page, step back to the last page.
  useEffect(() => {
    if (pagination && pagination.totalPages > 0 && page > pagination.totalPages) {
      update({ page: pagination.totalPages }, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination?.totalPages, page]);

  const listProps = {
    employees,
    onSelect: setSelected,
    selectedId: selected?.id,
  };

  let body: React.ReactNode;

  if (isLoading) {
    body =
      view === "cards" ? (
        <EmployeeCardGrid {...listProps} isLoading skeletonCount={8} />
      ) : (
        <EmployeeList {...listProps} isLoading skeletonRows={Math.min(pageSize, 10)} />
      );
  } else if (isError) {
    body = (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50">
          <AlertCircle aria-hidden="true" className="h-5 w-5 text-destructive" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">Couldn't load employees</p>
          <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Try again
        </button>
      </div>
    );
  } else if (employees.length === 0) {
    const Icon = hasActiveFilters ? SearchX : Users;
    body = (
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
          <Icon aria-hidden="true" className="h-5 w-5 text-muted" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">
            {hasActiveFilters ? "No one matches these filters" : "No employees yet"}
          </p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            {hasActiveFilters
              ? "Try a different search or status, or clear the filters to see everyone."
              : "Add your first employee to start building the directory."}
          </p>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-9 rounded-lg border border-border px-3 text-sm font-medium text-foreground hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear filters
          </button>
        )}
      </div>
    );
  } else {
    body = (
      <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
        {view === "cards" ? <EmployeeCardGrid {...listProps} /> : <EmployeeList {...listProps} />}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5">
      <EmployeeToolbar filters={filters} total={total} />

      <EmployeeStatusTabs
        value={status}
        onChange={(value) => update({ status: value })}
        counts={counts}
      />

      <section
        aria-label="Employee directory"
        className="rounded-xl border border-border bg-surface shadow-xs"
      >
        <EmployeeFilters
          search={searchInput}
          onSearch={setSearchInput}
          department={department}
          onDepartmentChange={(value) => update({ department: value })}
          employmentType={employmentType ?? "all"}
          onEmploymentTypeChange={(value) => update({ type: value })}
          view={view}
          onViewChange={setView}
          hasActiveFilters={hasActiveFilters}
          onClear={clearFilters}
          total={total}
          isFetching={isFetching && !isLoading}
        />

        {body}

        {pagination && total > 0 && !isError && (
          <EmployeeTablePagination
            pagination={pagination}
            onPageChange={(next) => update({ page: next }, false)}
            pageSize={pageSize}
            onPageSizeChange={(size) => update({ size })}
          />
        )}
      </section>

      <EmployeeQuickView employee={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default EmployeePage;
