import ConfirmDialog from "@/components/common/ConfirmDialog";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/features/employees/components/EditEmployeeModal/FormParts";
import { inputClass, textareaClass } from "@/features/employees/components/EditEmployeeModal/formStyles";
import { useManagers } from "@/features/employees/hooks/useManagers";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { FolderPlus, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAssignDepartmentManager } from "../hooks/useAssignManager";
import { useCreateDepartment } from "../hooks/useCreateDepartment";
import {
    DESCRIPTION_MAX,
    NAME_MAX,
    parseDepartmentError,
    validateDepartmentForm,
    type DepartmentFormErrors,
    type DepartmentFormField,
    type DepartmentFormValues,
} from "../utils/departmentForm";
import DepartmentMonogram from "./DepartmentMonogram";
import ManagerPicker from "./DepartmentForm/ManagerPicker";
import StatusChoice from "./DepartmentForm/StatusChoice";

const emptyForm: DepartmentFormValues = { name: "", description: "", status: "active", manager_id: "" };

/* "Create department" button and dialog. Admin only (the server enforces it too). */
const DepartmentModalForm = () => {
    const user = useAuthStore((state) => state.user);
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<DepartmentFormValues>(emptyForm);
    const [errors, setErrors] = useState<DepartmentFormErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const [saving, setSaving] = useState(false);

    const { mutateAsync: createDepartment } = useCreateDepartment();
    const { mutateAsync: assignManager } = useAssignDepartmentManager();
    const { data: managers = [], isLoading: managersLoading } = useManagers({ enabled: open });

    if (user?.role !== "admin") return null;

    const dirty =
        form.name.trim() !== "" || form.description.trim() !== "" || form.manager_id !== "" || form.status !== "active";

    const reset = () => {
        setForm(emptyForm);
        setErrors({});
        setFormError(null);
    };

    const close = () => {
        setOpen(false);
        reset();
    };

    const requestClose = () => {
        if (saving) return;
        if (dirty) setConfirmDiscard(true);
        else close();
    };

    const setField = <K extends DepartmentFormField>(name: K, value: DepartmentFormValues[K]) => {
        setForm((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
        setFormError(null);
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (saving) return;

        const found = validateDepartmentForm(form);
        if (Object.keys(found).length) {
            setErrors(found);
            document.getElementById(`create-${Object.keys(found)[0]}`)?.focus();
            return;
        }

        setSaving(true);
        try {
            const created = await createDepartment({
                name: form.name.trim(),
                description: form.description.trim() || undefined,
                status: form.status,
            });

            let managerFailed = false;
            if (form.manager_id && created?.id) {
                try {
                    await assignManager({ departmentId: created.id, payload: { manager_id: form.manager_id } });
                } catch {
                    managerFailed = true;
                }
            }

            close();
            const openAction = created?.id
                ? { label: "Open", onClick: () => navigate(`/departments/${created.id}`) }
                : undefined;

            if (managerFailed) {
                toast.warning(`${form.name.trim()} created, but the manager wasn't assigned`, {
                    description: "Open the department to assign one.",
                    action: openAction,
                });
            } else {
                toast.success(`${form.name.trim()} created`, {
                    description: "Admins and HR have been notified.",
                    action: openAction,
                });
            }
        } catch (error) {
            const parsed = parseDepartmentError(error);
            setErrors(parsed.fields);
            setFormError(parsed.message ?? null);
            const firstField = Object.keys(parsed.fields)[0];
            if (firstField) document.getElementById(`create-${firstField}`)?.focus();
        } finally {
            setSaving(false);
        }
    };

    const descriptionLength = form.description.trim().length;
    const previewName = form.name.trim() || "New department";

    return (
        <>
            <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : requestClose())}>
                <DialogTrigger asChild>
                    <Button className="h-9 gap-2 rounded-md px-3 text-sm text-white">
                        <FolderPlus className="h-4 w-4" />
                        Create department
                    </Button>
                </DialogTrigger>

                <DialogContent size="lg" className="overflow-hidden p-0">
                    <div className="flex items-center gap-4 border-b border-slate-200 bg-slate-50 px-6 py-5 pr-12">
                        <DepartmentMonogram
                            id={form.name.trim() || "new"}
                            name={previewName}
                            size="lg"
                            className={cn(!form.name.trim() && "bg-white text-slate-400 ring-slate-200")}
                        />
                        <div className="min-w-0 flex-1">
                            <DialogTitle className="truncate text-base font-semibold text-foreground">
                                {previewName}
                            </DialogTitle>
                            <DialogDescription className="mt-0.5 text-xs text-slate-500">
                                Departments group people for reporting, leave and payroll.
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

                            <FieldGroup title="Identity" description="You can add purpose, KPIs and responsibilities after creating it.">
                                <Field name="name" id="create-name" label="Name" required errors={errors} className="sm:col-span-2">
                                    <input
                                        id="create-name"
                                        value={form.name}
                                        onChange={(e) => setField("name", e.target.value)}
                                        placeholder="e.g. Technology & Products"
                                        maxLength={NAME_MAX}
                                        autoComplete="off"
                                        autoFocus
                                        className={inputClass}
                                        {...(errors.name && { "aria-invalid": true, "aria-describedby": "create-name-error" })}
                                    />
                                </Field>

                                <Field
                                    name="description"
                                    id="create-description"
                                    label="Description"
                                    errors={errors}
                                    className="sm:col-span-2"
                                    hint={
                                        <span className="flex justify-between gap-3">
                                            <span>Optional. What the team does, in a sentence or two.</span>
                                            <span className={cn("tabular-nums", descriptionLength > DESCRIPTION_MAX && "font-medium text-red-700")}>
                                                {descriptionLength}/{DESCRIPTION_MAX}
                                            </span>
                                        </span>
                                    }
                                >
                                    <textarea
                                        id="create-description"
                                        value={form.description}
                                        onChange={(e) => setField("description", e.target.value)}
                                        rows={3}
                                        placeholder="Builds and runs the products our clients use…"
                                        className={textareaClass}
                                        {...(errors.description && { "aria-invalid": true, "aria-describedby": "create-description-error" })}
                                    />
                                </Field>
                            </FieldGroup>

                            <FieldGroup title="Leadership & status">
                                <Field
                                    name="manager_id"
                                    id="create-manager_id"
                                    label="Manager"
                                    errors={errors}
                                    className="sm:col-span-2"
                                    hint={
                                        form.manager_id
                                            ? "They will be told they now lead this department."
                                            : "Optional. You can assign one later."
                                    }
                                >
                                    <ManagerPicker
                                        id="create-manager_id"
                                        value={form.manager_id}
                                        onChange={(value) => setField("manager_id", value)}
                                        managers={managers}
                                        isLoading={managersLoading}
                                        disabled={saving}
                                    />
                                </Field>

                                <Field name="status" id="create-status" label="Status" asGroup errors={errors} className="sm:col-span-2">
                                    <StatusChoice
                                        labelledBy="create-status-label"
                                        value={form.status}
                                        onChange={(value) => setField("status", value)}
                                        disabled={saving}
                                    />
                                </Field>
                            </FieldGroup>
                        </DialogBody>

                        <DialogFooter className="border-t border-slate-200 bg-white px-6 py-4">
                            <Button type="button" variant="outline" onClick={requestClose} disabled={saving}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={saving}>
                                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                                {saving ? "Creating…" : "Create department"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={confirmDiscard}
                onOpenChange={setConfirmDiscard}
                tone="warning"
                title="Discard this department?"
                description="What you've typed will be lost."
                confirmLabel="Discard"
                cancelLabel="Keep editing"
                onConfirm={() => {
                    setConfirmDiscard(false);
                    close();
                }}
            />
        </>
    );
};

export default DepartmentModalForm;
