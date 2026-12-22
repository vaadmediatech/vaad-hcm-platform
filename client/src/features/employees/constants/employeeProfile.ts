import type { EmployeeRole, EmployeeStatus, EmploymentType } from "../types/employee.types";

export const EMPLOYEE_STATUS_META: Record<
  EmployeeStatus,
  { label: string; dot: string; pill: string }
> = {
  active: { label: "Active", dot: "bg-emerald-500", pill: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  unconfirmed: { label: "Unconfirmed", dot: "bg-sky-500", pill: "border-sky-200 bg-sky-50 text-sky-700" },
  inactive: { label: "Inactive", dot: "bg-slate-400", pill: "border-slate-200 bg-slate-50 text-slate-600" },
  resigned: { label: "Resigned", dot: "bg-amber-500", pill: "border-amber-200 bg-amber-50 text-amber-700" },
  terminated: { label: "Terminated", dot: "bg-red-500", pill: "border-red-200 bg-red-50 text-red-700" },
  dismissed: { label: "Dismissed", dot: "bg-red-500", pill: "border-red-200 bg-red-50 text-red-700" },
};

export const EMPLOYEE_STATUS_ORDER: EmployeeStatus[] = [
  "active",
  "unconfirmed",
  "inactive",
  "resigned",
  "terminated",
  "dismissed",
];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  intern: "Intern",
};

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  admin: "Administrator",
  hr: "HR",
  manager: "Manager",
  employee: "Employee",
};

/** Types with a fixed end date: the contract or internship end date is required. */
export const FIXED_TERM_TYPES: EmploymentType[] = ["contract", "intern"];

export const isFixedTerm = (type: EmploymentType | null | undefined) =>
  !!type && FIXED_TERM_TYPES.includes(type);

export const EMPLOYMENT_TYPE_OPTIONS: Array<{
  value: EmploymentType;
  label: string;
  description: string;
}> = [
  { value: "full-time", label: "Full-time", description: "Permanent, standard hours" },
  { value: "part-time", label: "Part-time", description: "Permanent, reduced hours" },
  { value: "contract", label: "Contract", description: "Fixed term with an end date" },
  { value: "intern", label: "Intern", description: "Internship with an end date" },
];

/** Badge colours per type; the label always carries the meaning. */
export const EMPLOYMENT_TYPE_BADGE: Record<EmploymentType, string> = {
  "full-time": "bg-slate-100 text-slate-700",
  "part-time": "bg-indigo-50 text-indigo-700",
  contract: "bg-amber-50 text-amber-800",
  intern: "bg-sky-50 text-sky-700",
};
