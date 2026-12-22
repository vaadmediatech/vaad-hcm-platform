import { isAxiosError } from "axios";

export const NAME_MAX = 255;
export const DESCRIPTION_MAX = 500;

export type DepartmentFormField = "name" | "description" | "status" | "manager_id";
export type DepartmentFormErrors = Partial<Record<DepartmentFormField, string>>;

export interface DepartmentFormValues {
  name: string;
  description: string;
  status: "active" | "inactive";
  manager_id: string;
}

/** Same limits the server applies, so most mistakes are caught before saving. */
export const validateDepartmentForm = (form: Pick<DepartmentFormValues, "name" | "description">) => {
  const errors: DepartmentFormErrors = {};
  const name = form.name.trim();

  if (!name) errors.name = "Give the department a name.";
  else if (name.length < 2) errors.name = "The name must be at least 2 characters.";
  else if (name.length > NAME_MAX) errors.name = `The name cannot be longer than ${NAME_MAX} characters.`;

  if (form.description.trim().length > DESCRIPTION_MAX)
    errors.description = `Keep the description under ${DESCRIPTION_MAX} characters.`;

  return errors;
};

/** Turns an API error into field errors (duplicate name, Zod issues) or a general message. */
export const parseDepartmentError = (
  error: unknown
): { fields: DepartmentFormErrors; message?: string } => {
  if (!isAxiosError(error)) return { fields: {}, message: "Something went wrong. Please try again." };

  const status = error.response?.status;
  // Zod errors arrive as `detail` = z.treeifyError(...): { properties: { name: { errors: [...] } } }
  const data = error.response?.data as
    | { message?: string; detail?: { properties?: Record<string, { errors?: string[] }> } | null }
    | undefined;

  if (status === 409) {
    return { fields: { name: "Another department already uses this name." } };
  }

  const properties = data?.detail?.properties;
  if (status === 400 && properties) {
    const fields: DepartmentFormErrors = {};
    for (const [key, value] of Object.entries(properties)) {
      const first = value?.errors?.[0];
      if (first && (key === "name" || key === "description" || key === "status" || key === "manager_id")) {
        fields[key] = first;
      }
    }
    if (Object.keys(fields).length) return { fields };
  }

  if (status === 403) return { fields: {}, message: "You don't have permission to change this department." };

  return { fields: {}, message: data?.message ?? "Couldn't save the department. Please try again." };
};
