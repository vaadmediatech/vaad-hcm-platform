import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/features/employees/components/EditEmployeeModal/FormParts";
import { inputClass, textareaClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { cn } from "@/lib/utils";
import axios from "axios";
import { ClipboardList, Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useUpdateDepartment } from "../../hooks/useUpdateDepartment";
import type { Department, UpdateDepartmentDto } from "../../types/departments.types";

interface EditDepartmentProfileModalProps {
  department: Department;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ListKey = "core_responsibilities" | "key_outputs" | "kpis";

const LISTS: Array<{ key: ListKey; title: string; description: string; placeholder: string }> = [
  {
    key: "core_responsibilities",
    title: "Core responsibilities",
    description: "The main duties this department owns.",
    placeholder: "e.g. Run monthly payroll",
  },
  {
    key: "key_outputs",
    title: "Key outputs",
    description: "What the department delivers.",
    placeholder: "e.g. Approved payslips by the 25th",
  },
  {
    key: "kpis",
    title: "Key performance indicators",
    description: "How its performance is measured.",
    placeholder: "e.g. Payroll errors under 1%",
  },
];

const fromDepartment = (department: Department) => ({
  reports_to: department.reports_to ?? "",
  role_purpose: department.role_purpose ?? "",
  decision_authority: department.decision_authority ?? "",
  backup_continuity: department.backup_continuity ?? "",
  core_responsibilities: department.core_responsibilities?.length ? department.core_responsibilities : [""],
  key_outputs: department.key_outputs?.length ? department.key_outputs : [""],
  kpis: department.kpis?.length ? department.kpis : [""],
});

/*
 * Edits the department profile: purpose, reporting line, responsibilities, outputs,
 * KPIs, authority and continuity. Mount only while open so it starts from saved data.
 */
const EditDepartmentProfileModal = ({ department, open, onOpenChange }: EditDepartmentProfileModalProps) => {
  const [form, setForm] = useState(() => fromDepartment(department));
  const { mutateAsync, isPending } = useUpdateDepartment();

  const setText = (key: "reports_to" | "role_purpose" | "decision_authority" | "backup_continuity", value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const setItem = (key: ListKey, index: number, value: string) =>
    setForm((prev) => ({ ...prev, [key]: prev[key].map((item, i) => (i === index ? value : item)) }));

  const addItem = (key: ListKey) => {
    setForm((prev) => ({ ...prev, [key]: [...prev[key], ""] }));
    requestAnimationFrame(() => document.getElementById(`${key}-${form[key].length}`)?.focus());
  };

  const removeItem = (key: ListKey, index: number) =>
    setForm((prev) => {
      const next = prev[key].filter((_, i) => i !== index);
      return { ...prev, [key]: next.length ? next : [""] };
    });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
    const text = (value: string) => value.trim() || null;

    const payload: UpdateDepartmentDto = {
      reports_to: text(form.reports_to),
      role_purpose: text(form.role_purpose),
      decision_authority: text(form.decision_authority),
      backup_continuity: text(form.backup_continuity),
      core_responsibilities: clean(form.core_responsibilities),
      key_outputs: clean(form.key_outputs),
      kpis: clean(form.kpis),
    };

    try {
      await mutateAsync({ departmentId: department.id, payload });
      toast.success(`${department.name}'s profile was updated`);
      onOpenChange(false);
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined;
      toast.error(message || "Couldn't save the profile. Please try again.");
    }
  };

  const noErrors = {};

  return (
    <Dialog open={open} onOpenChange={(value) => !isPending && onOpenChange(value)}>
      <DialogContent size="lg" className="max-w-3xl">
        <DialogHeader icon={<ClipboardList />}>
          <DialogTitle>Department profile</DialogTitle>
          <DialogDescription>
            Describe what {department.name} is for and how its work is measured.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4 bg-slate-50/40 pt-5">
            <FieldGroup title="Purpose & reporting line">
              <Field name="reports_to" label="Reports to" hint="A role or another department, e.g. Managing Director." errors={noErrors}>
                <input
                  id="reports_to"
                  value={form.reports_to}
                  onChange={(e) => setText("reports_to", e.target.value)}
                  maxLength={255}
                  className={inputClass}
                />
              </Field>
              <div className="hidden sm:block" aria-hidden="true" />
              <Field name="role_purpose" label="Purpose" hint="One or two sentences: why this department exists." className="sm:col-span-2" errors={noErrors}>
                <textarea
                  id="role_purpose"
                  rows={3}
                  value={form.role_purpose}
                  onChange={(e) => setText("role_purpose", e.target.value)}
                  className={textareaClass}
                />
              </Field>
            </FieldGroup>

            {LISTS.map((list) => (
              <div key={list.key} className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
                  <div>
                    <h4 className="text-[13px] font-semibold text-foreground">{list.title}</h4>
                    <p className="mt-0.5 text-xs text-slate-500">{list.description}</p>
                  </div>
                  <span className="text-xs tabular-nums text-slate-400">
                    {form[list.key].filter((item) => item.trim()).length}
                  </span>
                </div>
                <ol className="space-y-2 p-5">
                  {form[list.key].map((item, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span className="w-5 shrink-0 text-right text-xs tabular-nums text-slate-400">{index + 1}.</span>
                      <input
                        id={`${list.key}-${index}`}
                        value={item}
                        onChange={(e) => setItem(list.key, index, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addItem(list.key);
                          }
                        }}
                        placeholder={list.placeholder}
                        aria-label={`${list.title} ${index + 1}`}
                        className={cn(inputClass, "h-9")}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(list.key, index)}
                        aria-label={`Remove ${list.title.toLowerCase()} ${index + 1}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => addItem(list.key)}
                      className="ml-7 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-primary/5"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" /> Add item
                    </button>
                  </li>
                </ol>
              </div>
            ))}

            <FieldGroup title="Authority & continuity">
              <Field name="decision_authority" label="Decision authority" hint="What this department can decide on its own." errors={noErrors}>
                <textarea
                  id="decision_authority"
                  rows={3}
                  value={form.decision_authority}
                  onChange={(e) => setText("decision_authority", e.target.value)}
                  className={textareaClass}
                />
              </Field>
              <Field name="backup_continuity" label="Backup & continuity" hint="Who covers when key people are away." errors={noErrors}>
                <textarea
                  id="backup_continuity"
                  rows={3}
                  value={form.backup_continuity}
                  onChange={(e) => setText("backup_continuity", e.target.value)}
                  className={textareaClass}
                />
              </Field>
            </FieldGroup>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {isPending ? "Saving…" : "Save profile"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditDepartmentProfileModal;
