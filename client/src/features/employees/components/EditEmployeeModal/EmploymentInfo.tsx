import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Department } from "@/features/departments/types/departments.types";
import { cn } from "@/lib/utils";
import { BadgeCheck, CalendarClock, ChevronDown, Clock, GraduationCap, X } from "lucide-react";
import { EMPLOYMENT_TYPE_OPTIONS, isFixedTerm } from "../../constants/employeeProfile";
import type { EmploymentType, Manager } from "../../types/employee.types";
import { Field, FieldGroup } from "./FormParts";
import { a11y, inputClass, selectClass, textareaClass, type SectionProps } from "./formStyles";

interface EmploymentInfoProps extends SectionProps {
  departments: Department[];
  managers: Manager[];
  /** Only admins can change system roles. */
  canChangeRole?: boolean;
}

const typeIcons: Record<EmploymentType, typeof BadgeCheck> = {
  "full-time": BadgeCheck,
  "part-time": Clock,
  contract: CalendarClock,
  intern: GraduationCap,
};

const ROLE_OPTIONS = [
  { value: "employee", label: "Employee", hint: "Sees their own records." },
  { value: "manager", label: "Manager", hint: "Also sees and approves for their direct reports." },
  { value: "hr", label: "HR", hint: "Manages people, leave, documents and payroll." },
  { value: "admin", label: "Admin", hint: "Full access, including roles and settings." },
] as const;

const EmploymentInfo = ({
  form,
  errors,
  changed,
  handleChange,
  handleSelectChange,
  departments,
  managers,
  canChangeRole = false,
}: EmploymentInfoProps) => {
  const field = { errors, changed };
  const selectedDepartments = departments.filter((department) => form.department_ids?.includes(department.id));
  const fixedTerm = isFixedTerm(form.employment_type);
  const roleHint = ROLE_OPTIONS.find((option) => option.value === form.role)?.hint;

  const toggleDepartment = (id: string, checked: boolean) => {
    const current = form.department_ids ?? [];
    handleSelectChange("department_ids", checked ? [...current, id] : current.filter((value) => value !== id));
  };

  return (
    <div className="space-y-4">
      <FieldGroup title="Role & reporting">
        <Field name="job_title" label="Job title" {...field}>
          <input id="job_title" name="job_title" value={form.job_title ?? ""} onChange={handleChange}
            placeholder="e.g. Product Designer" className={inputClass} {...a11y("job_title", errors)} />
        </Field>

        <Field name="role" label="System role" hint={canChangeRole ? roleHint : "Only an admin can change system roles."} {...field}>
          <select id="role" name="role" value={form.role ?? "employee"} onChange={handleChange}
            disabled={!canChangeRole} className={selectClass} {...a11y("role", errors)}>
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </Field>

        <Field name="manager_id" label="Reports to" {...field}>
          <select id="manager_id" name="manager_id" value={form.manager_id ?? ""} onChange={handleChange}
            className={selectClass} {...a11y("manager_id", errors)}>
            <option value="">No manager</option>
            {managers.map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.first_name} {manager.last_name}
                {manager.job_title ? ` · ${manager.job_title}` : ""}
              </option>
            ))}
          </select>
        </Field>

        <Field name="department_ids" label="Departments" asGroup {...field}>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" id="department_ids"
                className={cn(inputClass, "flex items-center justify-between gap-2 text-left")}>
                <span className={cn("truncate", !selectedDepartments.length && "text-slate-400")}>
                  {selectedDepartments.length
                    ? `${selectedDepartments.length} selected`
                    : "Select departments"}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-(--radix-popover-trigger-width) bg-white p-1.5">
              {departments.length === 0 ? (
                <p className="px-2 py-3 text-center text-xs text-slate-500">No departments yet.</p>
              ) : (
                <div className="max-h-60 overflow-y-auto">
                  {departments.map((department) => (
                    <label key={department.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-sm hover:bg-slate-50">
                      <Checkbox
                        checked={form.department_ids?.includes(department.id) ?? false}
                        onCheckedChange={(checked) => toggleDepartment(department.id, checked === true)}
                      />
                      <span className="truncate">{department.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </PopoverContent>
          </Popover>

          {selectedDepartments.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1">
              {selectedDepartments.map((department) => (
                <li key={department.id}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 py-0.5 pl-2.5 pr-1 text-xs text-slate-700">
                  {department.name}
                  <button type="button" onClick={() => toggleDepartment(department.id, false)}
                    aria-label={`Remove ${department.name}`}
                    className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700">
                    <X className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Field>
      </FieldGroup>

      <FieldGroup title="Employment terms" description="Type, start date, probation and, for fixed-term staff, the end date.">
        <Field name="employment_type" label="Employment type" asGroup className="sm:col-span-2" {...field}>
          <div role="radiogroup" aria-labelledby="employment_type-label" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {EMPLOYMENT_TYPE_OPTIONS.map((option, index) => {
              const Icon = typeIcons[option.value];
              const selected = form.employment_type === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  id={index === 0 ? "employment_type" : undefined}
                  aria-checked={selected}
                  onClick={() => handleSelectChange("employment_type", option.value)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/10",
                    selected
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    <Icon className={cn("h-4 w-4", selected ? "text-primary" : "text-slate-400")} aria-hidden="true" />
                    {option.label}
                  </span>
                  <span className="text-[11px] leading-snug text-slate-500">{option.description}</span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field name="hire_date" label="Start date" required {...field}>
          <input id="hire_date" name="hire_date" type="date" value={form.hire_date?.slice(0, 10) ?? ""}
            onChange={handleChange} className={inputClass} {...a11y("hire_date", errors)} />
        </Field>

        <Field name="probation_end_date" label="Probation ends" hint="Leave empty if there is no probation." {...field}>
          <input id="probation_end_date" name="probation_end_date" type="date"
            value={form.probation_end_date?.slice(0, 10) ?? ""} min={form.hire_date?.slice(0, 10) || undefined}
            onChange={handleChange} className={inputClass} {...a11y("probation_end_date", errors)} />
        </Field>

        {fixedTerm && (
          <Field
            name="contract_end_date"
            label={form.employment_type === "intern" ? "Internship ends" : "Contract ends"}
            required
            hint="HR and the line manager are reminded 30, 14, 7 and 1 days before."
            className="sm:col-span-2"
            {...field}
          >
            <input id="contract_end_date" name="contract_end_date" type="date"
              value={form.contract_end_date?.slice(0, 10) ?? ""} min={form.hire_date?.slice(0, 10) || undefined}
              onChange={handleChange} className={cn(inputClass, "sm:max-w-[calc(50%-0.625rem)]")}
              {...a11y("contract_end_date", errors)} />
          </Field>
        )}
      </FieldGroup>

      <FieldGroup title="Workspace">
        <Field name="work_email" label="Work email" {...field}>
          <input id="work_email" name="work_email" type="email" value={form.work_email ?? ""} onChange={handleChange}
            placeholder="name@company.com" className={inputClass} {...a11y("work_email", errors)} />
        </Field>

        <Field name="owns_personal_computer" label="Equipment" asGroup {...field}>
          <button
            type="button"
            role="switch"
            id="owns_personal_computer"
            aria-checked={form.owns_personal_computer ?? false}
            aria-labelledby="owns_personal_computer-label owns_personal_computer-text"
            onClick={() => handleSelectChange("owns_personal_computer", !form.owns_personal_computer)}
            className={cn(inputClass, "flex items-center justify-between gap-3 text-left")}
          >
            <span id="owns_personal_computer-text" className="text-sm text-foreground">
              Uses their own computer
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                form.owns_personal_computer ? "bg-primary" : "bg-slate-200"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-[left]",
                  form.owns_personal_computer ? "left-[18px]" : "left-0.5"
                )}
              />
            </span>
          </button>
        </Field>

        <Field name="job_description" label="Job description" className="sm:col-span-2" {...field}>
          <textarea id="job_description" name="job_description" rows={4} value={form.job_description ?? ""}
            onChange={handleChange} placeholder="Main responsibilities, scope and expectations"
            className={textareaClass} {...a11y("job_description", errors)} />
        </Field>
      </FieldGroup>
    </div>
  );
};

export default EmploymentInfo;
