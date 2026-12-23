import { z } from "zod";

/** Stored gender values. Leave types can be limited to female or male. */
export const GENDERS = ["female", "male", "prefer_not_to_say"] as const;
export type Gender = (typeof GENDERS)[number];

/** Normalizes free text ("Female", "M", "") to a stored gender; null clears it; undefined = not recognised. */
export const normalizeGender = (value: unknown): Gender | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const text = String(value).trim().toLowerCase().replace(/\s+/g, "_");
  if (!text) return null;
  if (text === "f" || text === "female") return "female";
  if (text === "m" || text === "male") return "male";
  if (text === "prefer_not_to_say") return "prefer_not_to_say";
  return undefined;
};

export const EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "intern"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

/** Types with a fixed end date: the contract or internship end date is required. */
export const FIXED_TERM_TYPES: readonly EmploymentType[] = ["contract", "intern"];

/** "Female", "M", "" and similar become a stored gender; "" or null clears it. */
const genderField = z.preprocess(
  (value) => {
    const normalized = normalizeGender(value);
    return normalized === undefined && value !== undefined ? value : normalized;
  },
  z.enum(GENDERS, "Choose female, male or prefer not to say").nullable().optional()
);

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD");

export const createEmployeeSchema = z
  .object({
    first_name: z.string().trim().min(2),
    last_name: z.string().trim().min(2),
    email: z.email(),
    phone: z.string().optional(),
    job_title: z.string().optional(),
    gender: genderField,
    hire_date: isoDay,
    employment_type: z.enum(EMPLOYMENT_TYPES).default("full-time"),
    contract_end_date: isoDay.optional(),
  })
  .superRefine((value, ctx) => {
    const fixedTerm = FIXED_TERM_TYPES.includes(value.employment_type);

    if (fixedTerm && !value.contract_end_date) {
      ctx.addIssue({
        code: "custom",
        path: ["contract_end_date"],
        message: "An end date is required for contract and intern staff",
      });
    }

    if (value.contract_end_date && value.contract_end_date <= value.hire_date) {
      ctx.addIssue({
        code: "custom",
        path: ["contract_end_date"],
        message: "The end date must be after the hire date",
      });
    }
  });

const optionalDate = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.coerce.date().nullable().optional()
);

export const updateEmployeeSchema = z.object({
  // Personal information
  first_name: z.string().min(2).optional(),
  middle_name: z.string().max(100).optional(),
  last_name: z.string().min(2).optional(),
  gender: genderField,
  date_of_birth: optionalDate,
  nationality: z.string().optional(),
  phone: z.string().optional(),
  alternate_phone: z.string().optional(),
  email: z.email().optional(),
  residential_address: z.string().optional(),
  city: z.string().optional(),
  state_of_residence: z.string().optional(),

  // Emergency contact
  emergency_contact_name: z.string().optional(),
  emergency_contact_relationship: z.string().optional(),
  emergency_contact_number: z.string().optional(),


  // Next of Kin
  next_of_kin_name: z.string().max(150).optional(),
  next_of_kin_relationship: z.string().max(50).optional(),
  next_of_kin_phone: z.string().max(20).optional(),
  next_of_kin_email: z.union([
  z.email().max(255),
  z.literal(""),
]).optional(),
  next_of_kin_address: z.string().optional(),

  // Employment
  role: z.enum(["employee", "manager", "hr", "admin"]).optional(),
  job_title: z.string().optional(),
  job_description: z.string().optional(),

  department_ids: z.array(z.string().check(z.uuid())).optional(),
  // "" or null removes the manager.
  manager_id: z.preprocess(
    (value) => (value === "" ? null : value),
    z.string().check(z.uuid()).nullable().optional()
  ),
  work_email: z.email().optional().or(z.literal("")),

  status: z.enum(["active", "inactive","unconfirmed","resigned","dismissed","terminated"]).optional(),
  employment_type: z.enum(EMPLOYMENT_TYPES).optional(),

  hire_date: optionalDate,
  probation_end_date: optionalDate,
  contract_end_date: optionalDate,
  date_exited: optionalDate,

  owns_personal_computer: z.boolean().optional(),

  // Payroll / bank
  paye_id: z.string().optional(),
  bank_name: z.string().optional(),
  account_number: z.string().optional(),
  account_name: z.string().optional(),
});

export type UpdateEmployeeDTO = z.infer<
  typeof updateEmployeeSchema
>;

export const getEmployeeSchema = z.object({
  id: z.uuid("Invalid employee ID"),
});

export const getAllEmployeesSchema = z.object({
    search: z.string().optional(),
    department: z.string().optional(),
    status: z.string().optional(),
    employment_type: z.enum(EMPLOYMENT_TYPES).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
});
export const contractsEndingQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(60),
});
