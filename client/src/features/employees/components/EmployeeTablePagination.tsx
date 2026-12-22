import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGE_SIZES } from "../constants/employeeTable";
import type { EmployeePagination } from "../types/employee.types";

interface EmployeeTablePaginationProps {
  pagination: EmployeePagination;
  onPageChange: (page: number) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

/* 1 … 4 5 [6] 7 8 … 20 — always first, last and two either side of the current page. */
function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push("gap");
    result.push(p);
  });
  return result;
}

const navButton =
  "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 text-sm text-foreground transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

const EmployeeTablePagination = ({
  pagination,
  onPageChange,
  pageSize,
  onPageSizeChange,
}: EmployeeTablePaginationProps) => {
  const { page, limit, total, totalPages, hasNextPage, hasPreviousPage } = pagination;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-4 text-sm text-muted">
        <p className="tabular-nums">
          Showing <span className="font-medium text-foreground">{start}–{end}</span> of{" "}
          <span className="font-medium text-foreground">{total.toLocaleString("en-US")}</span>
        </p>

        <label className="hidden items-center gap-2 sm:flex">
          <span>Rows</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 rounded-md border border-border bg-surface px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-end gap-1">
          <button
            type="button"
            disabled={!hasPreviousPage}
            onClick={() => onPageChange(page - 1)}
            className={navButton}
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          {/* Full window from sm up; compact "Page x of y" on phones */}
          <span className="px-2 text-sm tabular-nums text-muted sm:hidden">
            Page {page} of {totalPages}
          </span>

          <div className="hidden items-center gap-1 sm:flex">
            {pageWindow(page, totalPages).map((item, index) =>
              item === "gap" ? (
                <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-light">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onPageChange(item)}
                  className={cn(
                    navButton,
                    "tabular-nums",
                    item === page && "bg-primary font-medium text-white hover:bg-primary-hover"
                  )}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            disabled={!hasNextPage}
            onClick={() => onPageChange(page + 1)}
            className={navButton}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default EmployeeTablePagination;
