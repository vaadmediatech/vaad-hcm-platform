import { getEmployees } from "../api/employees.api";
import type { EmployeeFilters, EmployeeListItem } from "../types/employee.types";

const PAGE_LIMIT = 100; // server maximum for /api/employees

const COLUMNS: { header: string; value: (e: EmployeeListItem) => string | null | undefined }[] = [
  { header: "First name", value: (e) => e.first_name },
  { header: "Last name", value: (e) => e.last_name },
  { header: "Email", value: (e) => e.email },
  { header: "Phone", value: (e) => e.phone },
  { header: "Job title", value: (e) => e.job_title },
  { header: "Departments", value: (e) => e.departments?.map((d) => d.name).join("; ") },
  { header: "Status", value: (e) => e.status },
  { header: "Employment type", value: (e) => e.employment_type },
  { header: "Manager", value: (e) => e.manager?.name },
  { header: "Hire date", value: (e) => e.hire_date?.slice(0, 10) },
];

function toCsvCell(value: string | null | undefined): string {
  const text = value ?? "";
  // Neutralise spreadsheet formula injection, then quote when needed.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Downloads every employee matching the current filters (all pages, not just
 * the visible one) as a CSV file. Access rules are the API's: a manager only
 * receives their direct reports.
 */
export async function exportEmployeesCsv(
  filters: Omit<EmployeeFilters, "page" | "limit">
): Promise<number> {
  const rows: EmployeeListItem[] = [];
  let page = 1;

  for (;;) {
    const result = await getEmployees({ ...filters, page, limit: PAGE_LIMIT });
    rows.push(...result.data);
    if (!result.pagination.hasNextPage) break;
    page += 1;
  }

  const lines = [
    COLUMNS.map((c) => toCsvCell(c.header)).join(","),
    ...rows.map((row) => COLUMNS.map((c) => toCsvCell(c.value(row))).join(",")),
  ];

  // BOM so Excel opens UTF-8 names correctly.
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return rows.length;
}
