import type { ChangeEvent } from "react";
import type { UpdateEmployeeDTO } from "../../types/employee.types";
import type { EditField, FieldErrors } from "../../utils/editEmployeeForm";

/** Shared look for every control in the edit dialog. */
export const inputClass =
  "h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-300 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-500 aria-invalid:border-red-400 aria-invalid:ring-4 aria-invalid:ring-red-500/10";

export const selectClass = `${inputClass} appearance-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2216%22%20height=%2216%22%20fill=%22none%22%20stroke=%22%2394a3b8%22%20stroke-width=%222%22%20stroke-linecap=%22round%22%20stroke-linejoin=%22round%22%3E%3Cpath%20d=%22m4%206%204%204%204-4%22/%3E%3C/svg%3E')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9`;

export const textareaClass = `${inputClass} h-auto min-h-24 resize-y py-2.5 leading-relaxed`;

/** aria-invalid / aria-describedby for a field that has an error. */
export const a11y = (name: EditField, errors: FieldErrors) =>
  errors[name] ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};

/** Props every section of the edit form receives. */
export interface SectionProps {
  form: UpdateEmployeeDTO;
  errors: FieldErrors;
  changed: ReadonlySet<EditField>;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSelectChange: (name: EditField, value: string | boolean | string[]) => void;
}
