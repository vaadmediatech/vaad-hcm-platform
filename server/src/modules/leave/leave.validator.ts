import { EMPLOYMENT_TYPES } from "../employees/employee.validator.ts";
import { z } from 'zod'

/** Who a leave type is for. Empty lists mean everyone. */
const eligibilityFields = {
  eligible_genders: z.array(z.enum(["female", "male"])).max(2).transform((v) => [...new Set(v)]).optional(),
  eligible_employment_types: z.array(z.enum(EMPLOYMENT_TYPES)).max(4).transform((v) => [...new Set(v)]).optional(),
  min_service_months: z.number().int().min(0, "Service months can't be negative").max(120, "120 months at most").optional(),
};

export const CreateLeaveTypeSchema = z.object({
  name: z.string().min(2),
  is_paid: z.boolean().optional(),
  requires_document: z.boolean().optional(),
  carries_over: z.boolean().optional(),
  default_days_per_year: z.number().nullish(),
  max_carryover_days: z.number().nullish(),
  ...eligibilityFields,
})

export const getLeaveSchema = z.object({
  id: z.uuid("Invalid employee ID"),
});

export const getLeaveBalanceParamsSchema = z.object({
  id: z.uuid("Invalid employee ID"),
});
export const employeeIdParamsSchema = z.object({
  id: z.string().min(1),
});


export const getLeaveRequestSchema = z.object({
  employee_id: z.uuid("Invalid employee ID").optional(),
  status: z
    .enum([
      "pending",
      "approved",
      "rejected",
      "cancelled",
    ])
    .optional(),
  search: z.string().trim().optional(),
  leave_type_id: z.uuid("Invalid leave type ID").optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});


const dateOnly = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} must be a date (YYYY-MM-DD)`)
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .refine((date) => !Number.isNaN(date.getTime()), `${label} is not a valid date`);

export const submitRequestSchema = z
  .object({
    leave_type_id: z.uuid("Choose a leave type"),
    start_date: dateOnly("Start date"),
    end_date: dateOnly("End date"),
    reason: z
      .string()
      .trim()
      .max(1000, "Keep the reason under 1000 characters")
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: "The end date can't be before the start date",
    path: ["end_date"],
  });

export const onLeaveQuerySchema = z.object({
  days: z.coerce.number().int().min(0).max(90).optional().default(0),
});

export const approveOrRejectParamsSchema = z.object({
  id: z.uuid("Invalid leave request ID"),
});

export const approveOrRejectSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPROVE"),
  }),

  z.object({
    action: z.literal("REJECT"),
    rejectionReason: z
      .string()
      .trim()
      .min(1, "Rejection reason is required."),
  }),
]);

export const cancelLeaveRequestParamsSchema = z.object({
  id: z.uuid("Invalid leave request ID"),
});


export const updateLeaveTypeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Leave type name must be at least 3 characters.")
      .optional(),

    is_paid: z.boolean().optional(),

    carries_over: z.boolean().optional(),

    requires_document: z.boolean().optional(),

    max_carryover_days: z
      .number()
      .int()
      .min(0, "Maximum carryover days cannot be negative.")
      .nullable()
      .optional(),

    default_days_per_year: z
      .number()
      .int()
      .min(0, "Default days per year cannot be negative.")
      .nullable()
      .optional(),
    ...eligibilityFields,
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "Provide at least one field to update.",
    }
  )
  .refine(
    (data) =>
      !(data.is_paid === false && data.carries_over === true),
    {
      message: "Unpaid leave cannot carry over days.",
      path: ["carries_over"],
    }
  )
  .refine(
    (data) =>
      !(
        data.carries_over === false &&
        (data.max_carryover_days ?? 0) > 0
      ),
    {
      message:
        "Maximum carryover days must be 0 when carryover is disabled.",
      path: ["max_carryover_days"],
    }
  );
  