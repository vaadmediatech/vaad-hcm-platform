import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

export type DepartmentStatusFilter = "all" | "active" | "inactive";
export type DepartmentSort = "name" | "size" | "recent";

interface DepartmentToolBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: DepartmentStatusFilter;
  onStatusChange: (value: DepartmentStatusFilter) => void;
  counts: Record<DepartmentStatusFilter, number>;
  sort: DepartmentSort;
  onSortChange: (value: DepartmentSort) => void;
}

const STATUS_TABS: Array<{ value: DepartmentStatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

/* Search, status tabs with counts, and sort. Wraps on small screens; never scrolls. */
const DepartmentToolBar = ({
  search,
  onSearchChange,
  status,
  onStatusChange,
  counts,
  sort,
  onSortChange,
}: DepartmentToolBarProps) => (
  <div className="flex flex-wrap items-center gap-3">
    <div className="relative min-w-56 flex-1 sm:max-w-sm">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search by name, description or manager"
        aria-label="Search departments"
        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm shadow-xs outline-none placeholder:text-slate-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 [&::-webkit-search-cancel-button]:hidden"
      />
      {search && (
        <button
          type="button"
          onClick={() => onSearchChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>

    <div role="tablist" aria-label="Filter by status" className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs">
      {STATUS_TABS.map((tab) => {
        const selected = status === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onStatusChange(tab.value)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50 hover:text-foreground"
            )}
          >
            {tab.label}
            <span className={cn("rounded px-1 text-[11px] tabular-nums", selected ? "bg-white/15" : "bg-slate-100 text-slate-500")}>
              {counts[tab.value]}
            </span>
          </button>
        );
      })}
    </div>

    <label className="ml-auto flex items-center gap-2 text-sm text-slate-500">
      Sort
      <select
        value={sort}
        onChange={(event) => onSortChange(event.target.value as DepartmentSort)}
        className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-foreground shadow-xs outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10"
      >
        <option value="name">Name (A–Z)</option>
        <option value="size">Largest first</option>
        <option value="recent">Recently updated</option>
      </select>
    </label>
  </div>
);

export default DepartmentToolBar;
