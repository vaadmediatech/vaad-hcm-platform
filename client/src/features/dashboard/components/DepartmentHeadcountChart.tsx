import { useEmployeesByDepartment } from "../hooks/useEmployeesByDepartment";
import DashboardPanel, { PanelEmpty, PanelError, PanelSkeleton } from "./DashboardPanel";

const MAX_ROWS = 8;
const numberFormat = new Intl.NumberFormat("en-US");

interface Row {
  label: string;
  value: number;
}

/*
 * Headcount per department as horizontal bars: one series, one hue, sorted
 * largest first so long department names stay readable. Names and values are
 * printed as text, so the list doubles as the table view. Departments past
 * MAX_ROWS fold into a single "Other" row.
 */
const DepartmentHeadcountChart = ({ className }: { className?: string }) => {
  const { data, isLoading, error, refetch } = useEmployeesByDepartment();

  const departments = [...(data?.data ?? [])].sort((a, b) => b.employees - a.employees);
  const total = departments.reduce((sum, d) => sum + d.employees, 0);

  const rows: Row[] = departments
    .slice(0, MAX_ROWS)
    .map((d) => ({ label: d.department, value: d.employees }));

  const rest = departments.slice(MAX_ROWS);
  if (rest.length > 0) {
    rows.push({
      label: `Other (${rest.length} departments)`,
      value: rest.reduce((sum, d) => sum + d.employees, 0),
    });
  }

  const max = Math.max(...rows.map((r) => r.value), 1);

  let body: React.ReactNode;

  if (error) {
    body = <PanelError message="Unable to load department headcount." onRetry={refetch} />;
  } else if (isLoading) {
    body = <PanelSkeleton rows={5} />;
  } else if (rows.length === 0 || total === 0) {
    body = (
      <PanelEmpty
        title="No department data yet"
        description="Headcount appears here once employees are assigned to departments."
      />
    );
  } else {
    body = (
      <ul className="space-y-3">
        {rows.map((row) => {
          const share = Math.round((row.value / total) * 100);

          return (
            <li
              key={row.label}
              title={`${row.label}: ${numberFormat.format(row.value)} employees (${share}%)`}
              className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr_auto]"
            >
              <span className="truncate text-sm text-foreground">{row.label}</span>

              <span aria-hidden="true" className="relative h-2.5">
                <span
                  className="absolute inset-y-0 left-0 rounded-r bg-primary"
                  style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 1.5 : 0)}%` }}
                />
              </span>

              <span className="w-14 text-right text-sm tabular-nums text-foreground">
                {numberFormat.format(row.value)}
                <span className="sr-only"> employees, {share}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <DashboardPanel
      title="Headcount by department"
      description={
        total > 0 ? `${numberFormat.format(total)} employees across ${departments.length} departments` : undefined
      }
      action={{ label: "Departments", to: "/departments" }}
      className={className}
    >
      {body}
    </DashboardPanel>
  );
};

export default DepartmentHeadcountChart;
