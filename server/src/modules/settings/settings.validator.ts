import { NotificationType } from "@prisma/client";
import { z } from "zod";

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters`)
    .max(50, `${label} must not exceed 50 characters`);

export const updateMyProfileValidator = z.object({
  first_name: name("First name").optional(),
  last_name: name("Last name").optional(),
  // Middle name is optional: an empty string clears it.
  middle_name: name("Middle name").optional().or(z.literal("")),

  // Sign-in email and job title: admin/HR only (checked in the service).
  email: z
    .email("Please provide a valid email address")
    .trim()
    .max(100, "Email must not exceed 100 characters")
    .optional(),

  phone: z
    .string()
    .trim()
    .regex(/^(\+234|0)[789][01]\d{8}$/, "Please provide a valid Nigerian phone number")
    .optional()
    .or(z.literal("")),

  job_title: z
    .string()
    .trim()
    .min(2, "Job title must be at least 2 characters")
    .max(100, "Job title must not exceed 100 characters")
    .optional(),
});

/* Optional text that may be cleared with "". */
const clearable = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must not exceed ${max} characters`).optional();

export const updateOrganizationValidator = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters")
    .max(255, "Company name must not exceed 255 characters")
    .optional(),

  industry: clearable(100, "Industry"),

  email: z
    .email("Please provide a valid company email")
    .trim()
    .max(255, "Email must not exceed 255 characters")
    .optional()
    .or(z.literal("")),

  company_size: clearable(50, "Company size"),

  phone: clearable(20, "Phone number"),

  // "vaadmedia.com" is accepted and saved as "https://vaadmedia.com".
  website: z
    .string()
    .trim()
    .max(255, "Website must not exceed 255 characters")
    .transform((value) => (value && !/^https?:\/\//i.test(value) ? `https://${value}` : value))
    .pipe(z.url("Please provide a valid website address").or(z.literal("")))
    .optional(),

  street_address: clearable(255, "Street address"),
  city: clearable(100, "City"),
  state: clearable(100, "State"),
  country: clearable(100, "Country"),
});

export const updateNotificationPreferencesValidator = z.object({
  preferences: z
    .array(
      z.object({
        type: z.enum(NotificationType),
        inApp: z.boolean(),
        email: z.boolean(),
      })
    )
    .max(20),
});

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationValidator>;
