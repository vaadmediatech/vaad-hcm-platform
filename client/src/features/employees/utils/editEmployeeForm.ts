import axios from "axios";
import type { Employee, UpdateEmployeeDTO } from "../types/employee.types";
import { isFixedTerm } from "../constants/employeeProfile";
import { toGenderValue } from "./gender";

export type EditTab = "personal" | "kin" | "employment" | "emergency" | "account";
export type EditField = keyof UpdateEmployeeDTO;
export type FieldErrors = Partial<Record<EditField, string>>;

/** The tab each field lives on, and the label used in error messages. */
export const EDIT_FIELDS: Record<EditField, { tab: EditTab; label: string }> = {
  first_name: { tab: "personal", label: "First name" },
  last_name: { tab: "personal", label: "Last name" },
  middle_name: { tab: "personal", label: "Middle name" },
  email: { tab: "personal", label: "Personal email" },
  gender: { tab: "personal", label: "Gender" },
  date_of_birth: { tab: "personal", label: "Date of birth" },
  nationality: { tab: "personal", label: "Nationality" },
  phone: { tab: "personal", label: "Phone" },
  alternate_phone: { tab: "personal", label: "Alternate phone" },
  residential_address: { tab: "personal", label: "Address" },
  city: { tab: "personal", label: "City" },
  state_of_residence: { tab: "personal", label: "State" },
  next_of_kin_name: { tab: "kin", label: "Next of kin name" },
  next_of_kin_relationship: { tab: "kin", label: "Next of kin relationship" },
  next_of_kin_phone: { tab: "kin", label: "Next of kin phone" },
  next_of_kin_email: { tab: "kin", label: "Next of kin email" },
  next_of_kin_address: { tab: "kin", label: "Next of kin address" },

  role: { tab: "employment", label: "System role" },
  job_title: { tab: "employment", label: "Job title" },
  job_description: { tab: "employment", label: "Job description" },
  department_ids: { tab: "employment", label: "Departments" },
  manager_id: { tab: "employment", label: "Manager" },
  work_email: { tab: "employment", label: "Work email" },
  status: { tab: "employment", label: "Status" },
  employment_type: { tab: "employment", label: "Employment type" },
  hire_date: { tab: "employment", label: "Hire date" },
  probation_end_date: { tab: "employment", label: "Probation end date" },
  contract_end_date: { tab: "employment", label: "End date" },
  date_exited: { tab: "employment", label: "Exit date" },
  owns_personal_computer: { tab: "employment", label: "Owns personal computer" },

  emergency_contact_name: { tab: "emergency", label: "Emergency contact name" },
  emergency_contact_relationship: { tab: "emergency", label: "Emergency contact relationship" },
  emergency_contact_number: { tab: "emergency", label: "Emergency contact number" },

  paye_id: { tab: "account", label: "PAYE ID" },
  bank_name: { tab: "account", label: "Bank name" },
  account_number: { tab: "account", label: "Account number" },
  account_name: { tab: "account", label: "Account name" },
};

/** What someone may change on their own record (mirrors the server's self-service list). */
export const SELF_EDITABLE_FIELDS: EditField[] = [
  "phone",
  "alternate_phone",
  "residential_address",
  "city",
  "state_of_residence",
  "emergency_contact_name",
  "emergency_contact_relationship",
  "emergency_contact_number",
  "next_of_kin_name",
  "next_of_kin_relationship",
  "next_of_kin_phone",
  "next_of_kin_email",
  "next_of_kin_address",
];

const DATE_FIELDS: EditField[] = ["date_of_birth", "hire_date", "probation_end_date", "contract_end_date", "date_exited"];

const day = (value?: string | null) => (value ? value.slice(0, 10) : "");

export const mapEmployeeToForm = (employee: Employee): UpdateEmployeeDTO => ({
  first_name: employee.personal.first_name ?? "",
  last_name: employee.personal.last_name ?? "",
  middle_name: employee.personal.middle_name ?? "",
  email: employee.personal.email ?? "",
  gender: toGenderValue(employee.personal.gender),
  date_of_birth: day(employee.personal.date_of_birth),
  nationality: employee.personal.nationality ?? "",
  phone: employee.personal.phone ?? "",
  alternate_phone: employee.personal.alternate_phone ?? "",
  residential_address: employee.personal.residential_address ?? "",
  city: employee.personal.city ?? "",
  state_of_residence: employee.personal.state_of_residence ?? "",
  emergency_contact_name: employee.emergency_contact?.name ?? "",
  emergency_contact_relationship: employee.emergency_contact?.relationship ?? "",
  emergency_contact_number: employee.emergency_contact?.phone ?? "",

  next_of_kin_name: employee.next_of_kin?.name ?? "",
  next_of_kin_relationship: employee.next_of_kin?.relationship ?? "",
  next_of_kin_phone: employee.next_of_kin?.phone ?? "",
  next_of_kin_email: employee.next_of_kin?.email ?? "",
  next_of_kin_address: employee.next_of_kin?.address ?? "",

  role: employee.employment.role ?? "employee",
  job_title: employee.employment.job_title ?? "",
  job_description: employee.employment.job_description ?? "",
  department_ids: employee.employment.departments?.map((department) => department.id) ?? [],
  manager_id: employee.employment.manager?.id ?? "",
  work_email: employee.employment.work_email ?? "",
  employment_type: employee.employment.employment_type ?? "full-time",
  hire_date: day(employee.employment.hire_date),
  probation_end_date: day(employee.employment.probation_end_date),
  contract_end_date: day(employee.employment.contract_end_date),
  owns_personal_computer: employee.employment.owns_personal_computer ?? false,

  paye_id: employee.payroll?.paye_id ?? "",
  bank_name: employee.payroll?.bank_name ?? "",
  account_number: employee.payroll?.account_number ?? "",
  account_name: employee.payroll?.account_name ?? "",
});

const sameValue = (a: unknown, b: unknown) => {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");
  }
  return (a ?? "") === (b ?? "");
};

/**
 * Only the fields that changed and that the editor may send. An emptied date or a
 * removed manager is sent as null so the server clears it.
 */
export const buildChangedPayload = (
  initial: UpdateEmployeeDTO,
  form: UpdateEmployeeDTO,
  allowed: EditField[],
): Partial<Record<EditField, unknown>> => {
  const payload: Partial<Record<EditField, unknown>> = {};

  for (const field of allowed) {
    const next = form[field];
    if (sameValue(initial[field], next)) continue;

    if ((DATE_FIELDS.includes(field) || field === "manager_id") && next === "") {
      payload[field] = null;
    } else {
      payload[field] = next;
    }
  }

  return payload;
};

/** Checks the server would make, run first so the user lands on the right field. */
export const validateEditForm = (form: UpdateEmployeeDTO, selfOnly: boolean): FieldErrors => {
  const errors: FieldErrors = {};
  if (selfOnly) return errors;

  if ((form.first_name ?? "").trim().length < 2) errors.first_name = "Enter at least 2 characters.";
  if ((form.last_name ?? "").trim().length < 2) errors.last_name = "Enter at least 2 characters.";
  if (!form.email?.trim()) errors.email = "Personal email is required.";
  if (!form.hire_date) errors.hire_date = "Hire date is required.";

  if (isFixedTerm(form.employment_type)) {
    if (!form.contract_end_date) {
      errors.contract_end_date =
        form.employment_type === "intern" ? "Add the internship end date." : "Add the contract end date.";
    } else if (form.hire_date && form.contract_end_date <= form.hire_date) {
      errors.contract_end_date = "The end date must be after the hire date.";
    }
  }

  return errors;
};

const CODE_TO_FIELD: Record<string, EditField> = {
  CONTRACT_END_DATE_REQUIRED: "contract_end_date",
  INVALID_CONTRACT_END_DATE: "contract_end_date",
  HIRE_DATE_REQUIRED: "hire_date",
  EXIT_DATE_REQUIRED: "status",
  INVALID_EXIT_DATE: "status",
  ROLE_CHANGE_FORBIDDEN: "role",
  INVALID_MANAGER: "manager_id",
};

/** Turns a failed update into per-field errors, plus a message for anything left over. */
export const parseServerErrors = (error: unknown): { fields: FieldErrors; message?: string } => {
  if (!axios.isAxiosError(error)) return { fields: {}, message: undefined };

  const data = error.response?.data as
    | { code?: string; message?: string; detail?: unknown; errors?: { fieldErrors?: Record<string, string[]> } }
    | undefined;
  const fields: FieldErrors = {};

  for (const [field, messages] of Object.entries(data?.errors?.fieldErrors ?? {})) {
    if (field in EDIT_FIELDS && messages?.length) fields[field as EditField] = messages[0];
  }

  const codeField = data?.code ? CODE_TO_FIELD[data.code] : undefined;
  if (codeField && data?.message) fields[codeField] = data.message;

  if (error.response?.status === 409 && Array.isArray(data?.detail)) {
    for (const field of data.detail as string[]) {
      if (field in EDIT_FIELDS) fields[field as EditField] = `This ${EDIT_FIELDS[field as EditField].label.toLowerCase()} is already in use.`;
    }
  }

  const hasFields = Object.keys(fields).length > 0;
  return { fields, message: hasFields ? undefined : data?.message };
};
