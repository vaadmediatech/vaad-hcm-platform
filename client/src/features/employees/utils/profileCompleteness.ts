import type { Employee } from "../types/employee.types";

type Field = { label: string; value: unknown };

/* Which profile fields HR expects to be filled in; used for the completeness meter. */
const fieldsOf = (employee: Employee): Field[] => [
  { label: "Phone number", value: employee.personal.phone },
  { label: "Date of birth", value: employee.personal.date_of_birth },
  { label: "Gender", value: employee.personal.gender },
  { label: "Nationality", value: employee.personal.nationality },
  { label: "Residential address", value: employee.personal.residential_address },
  { label: "State of residence", value: employee.personal.state_of_residence },
  { label: "Job title", value: employee.employment.job_title },
  { label: "Department", value: employee.employment.departments?.length },
  { label: "Hire date", value: employee.employment.hire_date },
  { label: "Emergency contact", value: employee.emergency_contact.name && employee.emergency_contact.phone },
  { label: "Next of kin", value: employee.next_of_kin.name && employee.next_of_kin.phone },
  { label: "Bank account", value: employee.payroll.bank_name && employee.payroll.account_number },
  { label: "PAYE ID", value: employee.payroll.paye_id },
];

export const getProfileCompleteness = (employee: Employee) => {
  const fields = fieldsOf(employee);
  const missing = fields.filter((field) => !field.value).map((field) => field.label);
  const percent = Math.round(((fields.length - missing.length) / fields.length) * 100);

  return { percent, missing, total: fields.length };
};
