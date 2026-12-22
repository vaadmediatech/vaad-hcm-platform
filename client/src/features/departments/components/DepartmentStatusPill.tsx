import { cn } from "@/lib/utils";

interface DepartmentStatusPillProps {
  status: "active" | "inactive";
  className?: string;
}

/* Dot + label, so status never depends on colour alone. */
const DepartmentStatusPill = ({ status, className }: DepartmentStatusPillProps) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
      status === "active"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-slate-200 bg-slate-100 text-slate-600",
      className
    )}
  >
    <span
      aria-hidden="true"
      className={cn("h-1.5 w-1.5 rounded-full", status === "active" ? "bg-emerald-500" : "bg-slate-400")}
    />
    {status === "active" ? "Active" : "Inactive"}
  </span>
);

export default DepartmentStatusPill;
