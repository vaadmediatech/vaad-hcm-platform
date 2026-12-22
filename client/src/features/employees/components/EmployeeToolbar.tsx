import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth.store";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { EmployeeFilters } from "../types/employee.types";
import { exportEmployeesCsv } from "../utils/exportEmployeesCsv";
import EmployeeFormModal from "./EmployeeFormModal";

interface EmployeeToolbarProps {
  /** Current filters, so Export downloads exactly what the table is showing. */
  filters: Omit<EmployeeFilters, "page" | "limit">;
  total: number;
}

/* Page header: title, scope description and page-level actions. */
const EmployeeToolbar = ({ filters, total }: EmployeeToolbarProps) => {
  const role = useAuthStore((state) => state.user?.role);
  const [exporting, setExporting] = useState(false);

  const isManager = role === "manager";
  const canCreate = role === "admin" || role === "hr";

  const handleExport = async () => {
    setExporting(true);
    try {
      const count = await exportEmployeesCsv(filters);
      toast.success(`Exported ${count} ${count === 1 ? "employee" : "employees"}`);
    } catch {
      toast.error("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {isManager ? "My team" : "Employees"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isManager
            ? "People who report directly to you."
            : "Manage employee records, roles and reporting lines."}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleExport}
          disabled={exporting || total === 0}
          className="h-9 gap-2 border-border bg-surface px-3 text-foreground hover:bg-slate-50"
          title={total === 0 ? "Nothing to export" : "Download the filtered list as CSV"}
        >
          {exporting ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Download aria-hidden="true" className="h-4 w-4" />
          )}
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>

        {canCreate && <EmployeeFormModal />}
      </div>
    </header>
  );
};

export default EmployeeToolbar;
