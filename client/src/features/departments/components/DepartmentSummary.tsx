import { cn } from "@/lib/utils";
import { AlertTriangle, Building2, Crown, Users, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { Department } from "../types/departments.types";
import { plural } from "../utils/departmentDisplay";

interface DepartmentSummaryProps {
  departments: Department[];
}

interface TileProps {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
  detail: React.ReactNode;
  tone?: "default" | "warning";
}

const Tile = ({ icon: Icon, label, value, detail, tone = "default" }: TileProps) => (
  <div
    className={cn(
      "rounded-2xl border bg-white px-5 py-4",
      tone === "warning" ? "border-amber-200 bg-amber-50/50" : "border-slate-200"
    )}
  >
    <div className="flex items-center justify-between">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <Icon className={cn("h-4 w-4", tone === "warning" ? "text-amber-600" : "text-slate-400")} aria-hidden="true" />
    </div>
    <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-foreground tabular-nums">{value}</p>
    <p className="mt-0.5 truncate text-xs text-slate-500">{detail}</p>
  </div>
);

/* Four headline numbers about the organisation's structure. */
const DepartmentSummary = ({ departments }: DepartmentSummaryProps) => {
  const active = departments.filter((d) => d.status === "active").length;
  const assigned = departments.reduce((sum, d) => sum + (d.employee_count ?? 0), 0);
  const withoutManager = departments.filter((d) => !d.manager && d.status === "active");
  const largest = [...departments].sort((a, b) => (b.employee_count ?? 0) - (a.employee_count ?? 0))[0];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        icon={Building2}
        label="Departments"
        value={departments.length}
        detail={`${active} active · ${departments.length - active} inactive`}
      />
      <Tile
        icon={Users}
        label="People assigned"
        value={assigned}
        detail="Someone in two departments counts in both"
      />
      <Tile
        icon={AlertTriangle}
        label="Need a manager"
        value={withoutManager.length}
        tone={withoutManager.length ? "warning" : "default"}
        detail={
          withoutManager.length ? (
            <Link to={`/departments/${withoutManager[0].id}`} className="font-medium text-amber-800 hover:underline">
              Start with {withoutManager[0].name}
            </Link>
          ) : (
            "Every active department has one"
          )
        }
      />
      <Tile
        icon={Crown}
        label="Largest department"
        value={largest ? largest.name : "—"}
        detail={largest ? plural(largest.employee_count ?? 0, "person", "people") : "No departments yet"}
      />
    </div>
  );
};

export default DepartmentSummary;
