import { isAxiosError } from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

interface ErrorBody {
  message?: string;
  detail?: { properties?: Record<string, { errors?: string[] }> } | null;
}

/**
 * Puts the server's per-field validation messages on the form fields, and returns
 * a message for a toast (the first field error, or the server's message).
 */
export const applyServerErrors = <T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
  fallback: string
) => {
  if (!isAxiosError<ErrorBody>(error)) return fallback;
  if (!error.response) return "We couldn't reach the server. Check your connection and try again.";

  const properties = error.response.data?.detail?.properties ?? {};
  let first: string | undefined;

  for (const [field, value] of Object.entries(properties)) {
    const message = value.errors?.[0];
    if (!message) continue;
    first ??= message;
    if (fields.includes(field)) setError(field as Path<T>, { type: "server", message });
  }

  return first ?? error.response.data?.message ?? fallback;
};
