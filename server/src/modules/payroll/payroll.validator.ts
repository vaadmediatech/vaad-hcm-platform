import { MonthlyPayrollStatus } from "@prisma/client";
import { z } from "zod";

export const preparePayrollSchema = z.object({
    month: z.coerce.number().int("Month must be a whole number").min(1, "Month must be between 1 and 12").max(12, "Month must be between 1 and 12"),
    year: z.coerce.number().int("Year must be a whole number").min(2000, "Invalid payroll year").max(2100, "Invalid payroll year"),
    /** Calculate straight away (the usual case). */
    calculate: z.boolean().optional(),
});

export const payrollIdSchema = z.object({ payrollId: z.uuid("Invalid payroll ID") });

export const getPayrollsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
    status: z.enum(MonthlyPayrollStatus).optional(),
    search: z.string().trim().max(50).optional(),
});

export const getPayrollQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    department: z.string().trim().max(150).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
});
