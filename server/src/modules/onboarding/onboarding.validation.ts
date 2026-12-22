import { z } from "zod";

export const MATERIAL_TYPES = ["DOCUMENT", "VIDEO", "SLIDES", "LINK", "PAGE"] as const;
export const SECTIONS = ["COMPANY", "POLICIES", "ROLE_TRAINING", "OTHER"] as const;

/** Materials arrive as multipart form data, so booleans and numbers come in as strings. */
const formBoolean = z.preprocess(
  (value) => (value === "true" || value === true ? true : value === "false" || value === false ? false : value),
  z.boolean()
);

const optionalText = (max: number, message: string) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().max(max, message).nullable().optional()
  );

const httpUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z
    .url({ protocol: /^https?$/, message: "Enter a full link starting with https://" })
    .max(2000, "The link is too long")
    .nullable()
    .optional()
);

const materialFields = {
  title: z.string().trim().min(1, "Give the material a title").max(200, "Keep the title under 200 characters"),
  description: optionalText(500, "Keep the description under 500 characters"),
  type: z.enum(MATERIAL_TYPES),
  section: z.enum(SECTIONS),
  url: httpUrl,
  body: optionalText(20000, "The page is too long (20,000 characters at most)"),
  isRequired: formBoolean,
  requiresAcknowledgement: formBoolean,
  estimatedMinutes: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.coerce.number().int("Use whole minutes").min(1, "At least 1 minute").max(600, "600 minutes at most").nullable()
  ),
  sortOrder: z.coerce.number().int("Sort order must be a whole number").min(0, "Sort order cannot be negative"),
  isActive: formBoolean,
};

export const createOnboardingMaterialSchema = z.object({
  ...materialFields,
  type: materialFields.type.default("DOCUMENT"),
  section: materialFields.section.default("COMPANY"),
  isRequired: materialFields.isRequired.default(true),
  requiresAcknowledgement: materialFields.requiresAcknowledgement.default(false),
  estimatedMinutes: materialFields.estimatedMinutes.optional(),
  sortOrder: materialFields.sortOrder.optional(),
  isActive: materialFields.isActive.optional(),
});

export type CreateOnboardingMaterialInput = z.infer<typeof createOnboardingMaterialSchema>;

export const updateOnboardingMaterialSchema = z
  .object(materialFields)
  .partial()
  .extend({
    /** "true" removes the uploaded file (when switching to a link or page). */
    removeFile: formBoolean.optional(),
  });

export type UpdateOnboardingMaterialInput = z.infer<typeof updateOnboardingMaterialSchema>;

export const reorderMaterialsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(500),
});

const dateOnly = z.iso.date("Use a date like 2027-01-31");

export const startOnboardingSchema = z.object({
  employeeIds: z.array(z.uuid("Invalid employee")).min(1, "Choose at least one person").max(200),
  startDate: dateOnly.optional(),
  dueDate: dateOnly.optional(),
});

export const updateAssignmentSchema = z.object({
  dueDate: dateOnly,
});

export const acknowledgeSchema = z.object({
  fullName: z.string().trim().min(2, "Type your full name").max(255),
  agree: z.literal(true, "Tick the box to confirm you have read and agree"),
});

export const listAssignmentsSchema = z.object({
  status: z.enum(["all", "in_progress", "overdue", "completed"]).default("all"),
  search: z.string().trim().max(100).optional(),
});
