import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/features/employees/components/EditEmployeeModal/FormParts";
import { inputClass, textareaClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { useManagers } from "@/features/employees/hooks/useManagers";
import { cn } from "@/lib/utils";
import { BellRing, Loader2, RotateCcw } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAssignDepartmentManager } from "../../hooks/useAssignManager";
import { useRemoveDepartmentManager } from "../../hooks/useRemoveManager";
import { useUpdateDepartment } from "../../hooks/useUpdateDepartment";
import type { UpdateDepartmentDto } from "../../types/departments.types";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  parseDepartmentError,
  validateDepartmentForm,
  type DepartmentFormErrors,
  type DepartmentFormField,
  type DepartmentFormValues,
} from "../../utils/departmentForm";
import { plural } from "../../utils/departmentDisplay";
import DepartmentMonogram from "../DepartmentMonogram";
import ManagerPicker from "../DepartmentForm/ManagerPicker";
import StatusChoice from "../DepartmentForm/StatusChoice";

interface Department {
  id: string;
  name: string;
  description?: string | null;
  status: "active" | "inactive";
  manager_id?: string | null;
  employee_count?: number;
}

interface EditDepartmentModalProps {
  department: Department;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const toForm = (department: Department): DepartmentFormValues => ({
  name: department.name ?? "",
  description: department.description ?? "",
  status: department.status ?? "active",
  manager_id: department.manager_id ?? "",
});

/**
 * Edit a department's name, description, manager and status.
 * Mount it only while open: the form starts from the department it receives.
 */
const EditDepartmentModal = ({ department, open, onOpenChange }: EditDepartmentModalProps) => {
  const [initial] = useState(() => toForm(department));
  const [form, setForm] = useState<DepartmentFormValues>(initial);
  const [errors, setErrors] = useState<DepartmentFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: managers = [], isLoading: managersLoading } = useManagers();
  const { mutateAsync: updateDepartment } = useUpdateDepartment();
  const { mutateAsync: assignManager } = useAssignDepartmentManager();
  const { mutateAsync: removeManager } = useRemoveDepartmentManager();

  const changed = useMemo(() => {
    const set = new Set<DepartmentFormField>();
    if (form.name.trim() !== initial.name) set.add("name");
    if (form.description.trim() !== initial.description.trim()) set.add("description");
    if (form.status !== initial.status) set.add("status");
    if (form.manager_id !== initial.manager_id) set.add("manager_id");
    return set;
  }, [form, initial]);

  const dirty = changed.size > 0;
  const members = department.employee_count ?? 0;

  const setField = <K extends DepartmentFormField>(name: K, value: DepartmentFormValues[K]) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormError(null);
  };

  const requestClose = () => {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else onOpenChange(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dirty || saving) return;

    const found = validateDepartmentForm(form);
    if (Object.keys(found).length) {
      setErrors(found);
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }

    const payload: UpdateDepartmentDto = {};
    if (changed.has("name")) payload.name = form.name.trim();
    if (changed.has("description")) payload.description = form.description.trim() || null;
    if (changed.has("status")) payload.status = form.status;

    setSaving(true);
    try {
      if (Object.keys(payload).length) {
        await updateDepartment({ departmentId: department.id, payload });
      }

      if (changed.has("manager_id")) {
        if (form.manager_id) {
          await assignManager({ departmentId: department.id, payload: { manager_id: form.manager_id } });
        } else {
          await removeManager({ departmentId: department.id });
        }
      }

      toast.success(`${payload.name ?? department.name} updated`, {
        description: "Everyone affected has been notified.",
      });
      onOpenChange(false);
    } catch (error) {
      const parsed = parseDepartmentError(error);
      setErrors(parsed.fields);
      setFormError(parsed.message ?? null);
      const firstField = Object.keys(parsed.fields)[0];
      if (firstField) document.getElementById(firstField)?.focus();
    } finally {
      setSaving(false);
    }
  };

  // What saving will tell people, so the editor knows the reach of the change.
  const notices: string[] = [];
  if (changed.has("name") || changed.has("status")) {
    const what = [changed.has("name") && "the new name", changed.has("status") && `that it is now ${form.status}`]
      .filter(Boolean)
      .join(" and ");
    notices.push(`${plural(members, "member")}, the manager and HR will hear about ${what}.`);
  }
  if (changed.has("manager_id")) {
    const next = managers.find((manager) => manager.id === form.manager_id);
    notices.push(
      next
        ? `${next.first_name} ${next.last_name} will be told they now lead this department, and the team will be told too.`
        : "The team will be told the department no longer has a manager."
    );
    if (initial.manager_id) notices.push("The current manager will be told they no longer lead it.");
  }
  if (!changed.has("name") && !changed.has("status") && changed.has("description") && form.manager_id) {
    notices.push("The manager will be told the description changed.");
  }

  const descriptionLength = form.description.trim().length;
  const previewName = form.name.trim() || department.name;

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
        <DialogContent size="lg" className="overflow-hidden p-0">
          {/* Header: live preview of the department */}
          <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-50 px-6 py-5 pr-12">
            <DepartmentMonogram id={department.id} name={previewName} size="lg" />
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-base font-semibold text-foreground">{previewName}</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-slate-500">
                Edit department · {plural(members, "person", "people")} ·{" "}
                <span className={form.status === "active" ? "text-emerald-700" : "text-slate-600"}>
                  {form.status === "active" ? "Active" : "Inactive"}
                </span>
              </DialogDescription>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-5 bg-slate-50/60 px-6 py-5">
              {formError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <FieldGroup title="Identity" description="How the department appears across VAAD HR.">
                <Field name="name" label="Name" required errors={errors} changed={changed} className="sm:col-span-2">
                  <input
                    id="name"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. Engineering"
                    maxLength={NAME_MAX}
                    autoComplete="off"
                    className={inputClass}
                    {...(errors.name && { "aria-invalid": true, "aria-describedby": "name-error" })}
                  />
                </Field>

                <Field
                  name="description"
                  label="Description"
                  errors={errors}
                  changed={changed}
                  className="sm:col-span-2"
                  hint={
                    <span className="flex justify-between gap-3">
                      <span>What the team does, in a sentence or two.</span>
                      <span className={cn("tabular-nums", descriptionLength > DESCRIPTION_MAX && "font-medium text-red-700")}>
                        {descriptionLength}/{DESCRIPTION_MAX}
                      </span>
                    </span>
                  }
                >
                  <textarea
                    id="description"
                    value={form.description}
                    onChange={(e) => setField("description", e.target.value)}
                    rows={3}
                    placeholder="Builds and runs the products our clients use…"
                    className={textareaClass}
                    {...(errors.description && { "aria-invalid": true, "aria-describedby": "description-error" })}
                  />
                </Field>
              </FieldGroup>

              <FieldGroup title="Leadership & status">
                <Field
                  name="manager_id"
                  label="Manager"
                  errors={errors}
                  changed={changed}
                  className="sm:col-span-2"
                  hint={
                    form.manager_id
                      ? "The person accountable for this team. They are shown on the department page."
                      : "No one is accountable for this team yet."
                  }
                >
                  <ManagerPicker
                    id="manager_id"
                    value={form.manager_id}
                    onChange={(value) => setField("manager_id", value)}
                    managers={managers}
                    isLoading={managersLoading}
                    disabled={saving}
                  />
                </Field>

                <Field name="status" label="Status" asGroup errors={errors} changed={changed} className="sm:col-span-2">
                  <StatusChoice
                    labelledBy="status-label"
                    value={form.status}
                    onChange={(value) => setField("status", value)}
                    disabled={saving}
                  />
                </Field>
              </FieldGroup>

              {notices.length > 0 && (
                <div className="flex gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3" aria-live="polite">
                  <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5 text-xs leading-relaxed text-slate-700">
                    <p className="font-medium text-foreground">When you save</p>
                    {notices.map((notice) => (
                      <p key={notice}>{notice}</p>
                    ))}
                  </div>
                </div>
              )}
            </DialogBody>

            <DialogFooter className="items-center border-t border-slate-200 bg-white px-6 py-4 sm:justify-between">
              <div className="flex items-center gap-3 text-xs text-slate-500">
                {dirty ? (
                  <>
                    <span>
                      <span className="font-medium text-foreground">{changed.size}</span> unsaved{" "}
                      {changed.size === 1 ? "change" : "changes"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setForm(initial);
                        setErrors({});
                        setFormError(null);
                      }}
                      disabled={saving}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Undo all
                    </button>
                  </>
                ) : (
                  <span>No changes yet</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={requestClose} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!dirty || saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        tone="warning"
        title="Discard your changes?"
        description={`You have ${plural(changed.size, "unsaved change")} to ${department.name}. They will be lost.`}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setConfirmDiscard(false);
          onOpenChange(false);
        }}
      />
    </>
  );
};

export default EditDepartmentModal;
