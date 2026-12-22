import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import {
    AlertCircle,
    BriefcaseBusiness,
    CreditCard,
    HeartHandshake,
    RotateCcw,
    ShieldCheck,
    UserRound,
    type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import ButtonLoader from "@/components/common/ButtonLoader";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import { EMPLOYEE_STATUS_META } from "../../constants/employeeProfile";
import { useManagers } from "../../hooks/useManagers";
import { useUpdateEmployee } from "../../hooks/useUpdateEmployee";
import type { Employee, UpdateEmployeeDTO } from "../../types/employee.types";
import {
    EDIT_FIELDS,
    SELF_EDITABLE_FIELDS,
    buildChangedPayload,
    mapEmployeeToForm,
    parseServerErrors,
    validateEditForm,
    type EditField,
    type EditTab,
    type FieldErrors,
} from "../../utils/editEmployeeForm";
import EmploymentTypeBadge from "../EmploymentTypeBadge";
import EmergencyInfo from "./EmergencyInfo";
import EmploymentInfo from "./EmploymentInfo";
import { SectionHeader } from "./FormParts";
import NextOfKinInfo from "./NextOfKinInfo";
import PayrollAndBank from "./PayrollAndBank";
import PersonalInfo from "./PersonalInfo";

interface EmployeeEditModalProps {
    employee: Employee;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    isMyProfile?: boolean;
}

interface SectionMeta {
    id: EditTab;
    label: string;
    description: string;
    icon: LucideIcon;
}

const SECTIONS: SectionMeta[] = [
    { id: "personal", label: "Personal details", description: "Identity, contact and home address", icon: UserRound },
    { id: "kin", label: "Next of kin", description: "Legal next of kin", icon: HeartHandshake },
    { id: "employment", label: "Employment", description: "Role, reporting line and terms", icon: BriefcaseBusiness },
    { id: "emergency", label: "Emergency contact", description: "Who to call first", icon: ShieldCheck },
    { id: "account", label: "Payroll & bank", description: "Tax ID and salary account", icon: CreditCard },
];

const SELF_SECTIONS: EditTab[] = ["personal", "kin", "emergency"];

/** Fields staff with full edit rights may send; status and exit date have their own flows. */
const FULL_EDIT_FIELDS = (Object.keys(EDIT_FIELDS) as EditField[]).filter(
    (field) => field !== "status" && field !== "date_exited"
);

const sectionDomId = (id: EditTab) => `edit-section-${id}`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/*
 * Mount this only while it is open (the pages render it conditionally), so the form
 * always starts from the employee's current record.
 */
const EmployeeEditModal = ({ employee, open, onOpenChange, isMyProfile = false }: EmployeeEditModalProps) => {
    const viewer = useAuthStore((state) => state.user);
    const isAdmin = viewer?.role === "admin";

    // HR (and everyone else but admin) can only self-serve on their own record.
    const selfOnly = isMyProfile || (!isAdmin && viewer?.id === employee.id);
    const sections = selfOnly ? SECTIONS.filter((section) => SELF_SECTIONS.includes(section.id)) : SECTIONS;

    const initial = useMemo(() => mapEmployeeToForm(employee), [employee]);
    const [form, setForm] = useState<UpdateEmployeeDTO>(initial);
    const [activeSection, setActiveSection] = useState<EditTab>("personal");
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formMessage, setFormMessage] = useState<string>();
    const [confirmDiscard, setConfirmDiscard] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const { data: departments = [] } = useDepartments({ enabled: open && !selfOnly });
    const { data: managers = [] } = useManagers({ enabled: open && !selfOnly });
    const managerOptions = managers.filter((manager) => manager.id !== employee.id);

    const { isPending, mutateAsync } = useUpdateEmployee();

    const allowedFields = selfOnly
        ? SELF_EDITABLE_FIELDS
        : FULL_EDIT_FIELDS.filter((field) => isAdmin || field !== "role");

    const payload = buildChangedPayload(initial, form, allowedFields);
    const changed = new Set(Object.keys(payload) as EditField[]);
    const changedCount = changed.size;
    const isDirty = changedCount > 0;

    const errorEntries = Object.entries(errors) as [EditField, string][];
    const countIn = (section: EditTab, fields: Iterable<EditField>) =>
        [...fields].filter((field) => EDIT_FIELDS[field].tab === section).length;

    // Highlight the section being read in the side rail.
    useEffect(() => {
        const root = scrollRef.current;
        if (!root) return;

        const visible = new Map<string, boolean>();
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting));
                const first = sections.find((section) => visible.get(sectionDomId(section.id)));
                if (first) setActiveSection(first.id);
            },
            { root, rootMargin: "0px 0px -65% 0px" }
        );

        sections.forEach((section) => {
            const element = document.getElementById(sectionDomId(section.id));
            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
        // Sections only change with selfOnly, which is fixed for the dialog's lifetime.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selfOnly]);

    const scrollToSection = (id: EditTab) => {
        setActiveSection(id);
        document.getElementById(sectionDomId(id))?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const clearError = (name: string) => {
        if (name in errors) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[name as EditField];
                return next;
            });
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        clearError(name);
    };

    const handleSelectChange = (name: EditField, value: string | boolean | string[]) => {
        setForm((prev) => ({ ...prev, [name]: value }));
        clearError(name);
    };

    /** Scrolls to the field and puts the cursor in it. */
    const goToField = (field: EditField) => {
        const element = document.getElementById(field);
        if (!element) {
            scrollToSection(EDIT_FIELDS[field].tab);
            return;
        }
        element.scrollIntoView({ block: "center", behavior: "smooth" });
        element.focus({ preventScroll: true });
    };

    const showErrors = (fieldErrors: FieldErrors) => {
        setErrors(fieldErrors);
        const order = sections.map((section) => section.id);
        const first = (Object.keys(fieldErrors) as EditField[]).sort(
            (a, b) => order.indexOf(EDIT_FIELDS[a].tab) - order.indexOf(EDIT_FIELDS[b].tab)
        )[0];
        if (first) requestAnimationFrame(() => goToField(first));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isPending || !isDirty) return;

        setFormMessage(undefined);
        const clientErrors = validateEditForm(form, selfOnly);
        if (Object.keys(clientErrors).length > 0) {
            showErrors(clientErrors);
            return;
        }

        try {
            await mutateAsync({ employeeId: employee.id, payload: payload as Partial<UpdateEmployeeDTO> });
            onOpenChange(false);
            toast.success(
                selfOnly ? "Your details were updated." : `${employee.full_name}'s details were updated.`
            );
        } catch (error) {
            const { fields, message } = parseServerErrors(error);
            if (Object.keys(fields).length > 0) {
                showErrors(fields);
            } else {
                setFormMessage(message || "We couldn't save the changes. Please try again.");
                scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            }
        }
    };

    const resetForm = () => {
        setForm(initial);
        setErrors({});
        setFormMessage(undefined);
    };

    const requestClose = () => {
        if (isPending) return;
        if (isDirty) {
            setConfirmDiscard(true);
            return;
        }
        onOpenChange(false);
    };

    const handleOpenChange = (value: boolean) => {
        if (value) onOpenChange(true);
        else requestClose();
    };

    const status = EMPLOYEE_STATUS_META[employee.employment.status];
    const sectionProps = { form, errors, changed, handleChange, handleSelectChange };

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent size="xl" className="h-[min(860px,calc(100dvh-2rem))] max-w-5xl">
                    {/* Who is being edited */}
                    <div className="flex items-center gap-4 border-b border-slate-200 px-6 py-5 pr-16">
                        <PersonAvatar
                            firstName={employee.personal.first_name}
                            lastName={employee.personal.last_name}
                            avatarUrl={employee.avatar_url}
                            size="lg"
                            className="ring-4 ring-slate-100"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                                {selfOnly ? "Edit my details" : "Edit employee"}
                            </p>
                            <DialogTitle className="truncate text-lg font-semibold text-foreground">
                                {employee.full_name}
                            </DialogTitle>
                            <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                <span className="truncate">{employee.employment.job_title || "No job title"}</span>
                                {employee.employee_code && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono">{employee.employee_code}</span>
                                    </>
                                )}
                            </DialogDescription>
                        </div>
                        <div className="hidden shrink-0 items-center gap-2 sm:flex">
                            <EmploymentTypeBadge type={employee.employment.employment_type} showFullTime />
                            {status && (
                                <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", status.pill)}>
                                    <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} aria-hidden="true" />
                                    {status.label}
                                </span>
                            )}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
                        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                            {/* Section rail */}
                            <nav
                                aria-label="Form sections"
                                className="shrink-0 border-b border-slate-200 bg-slate-50/70 md:w-60 md:border-b-0 md:border-r"
                            >
                                <ul className="flex gap-1 overflow-x-auto p-2 md:flex-col md:gap-0.5 md:overflow-visible md:p-3">
                                    {sections.map((section) => {
                                        const Icon = section.icon;
                                        const active = activeSection === section.id;
                                        const sectionErrors = countIn(section.id, errorEntries.map(([field]) => field));
                                        const sectionChanges = countIn(section.id, changed);

                                        return (
                                            <li key={section.id} className="shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => scrollToSection(section.id)}
                                                    aria-current={active ? "true" : undefined}
                                                    className={cn(
                                                        "group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                                        active
                                                            ? "bg-white text-foreground shadow-sm ring-1 ring-slate-200"
                                                            : "text-slate-600 hover:bg-white/70 hover:text-foreground"
                                                    )}
                                                >
                                                    <Icon
                                                        className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-slate-400")}
                                                        aria-hidden="true"
                                                    />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-[13px] font-medium">{section.label}</span>
                                                        <span className="hidden truncate text-[11px] text-slate-500 md:block">
                                                            {section.description}
                                                        </span>
                                                    </span>
                                                    {sectionErrors > 0 ? (
                                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-semibold text-white">
                                                            {sectionErrors}
                                                            <span className="sr-only"> {plural(sectionErrors, "error")}</span>
                                                        </span>
                                                    ) : sectionChanges > 0 ? (
                                                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1.5 text-[11px] font-semibold text-primary">
                                                            {sectionChanges}
                                                            <span className="sr-only"> {plural(sectionChanges, "change")}</span>
                                                        </span>
                                                    ) : null}
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>

                                {selfOnly && (
                                    <p className="hidden px-6 pt-2 text-[11px] leading-relaxed text-slate-500 md:block">
                                        Job, pay and bank details are managed by HR.
                                    </p>
                                )}
                            </nav>

                            {/* All sections, one scroll */}
                            <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-slate-50/40 px-4 py-5 sm:px-6">
                                {(errorEntries.length > 0 || formMessage) && (
                                    <div
                                        role="alert"
                                        className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                                    >
                                        <p className="flex items-center gap-2 font-medium">
                                            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            {formMessage ??
                                                `Fix ${errorEntries.length === 1 ? "this" : `these ${errorEntries.length}`} before saving`}
                                        </p>
                                        {errorEntries.length > 0 && (
                                            <ul className="mt-2 space-y-1 pl-6">
                                                {errorEntries.map(([field, message]) => (
                                                    <li key={field}>
                                                        <button
                                                            type="button"
                                                            onClick={() => goToField(field)}
                                                            className="text-left underline-offset-2 hover:underline"
                                                        >
                                                            <span className="font-medium">{EDIT_FIELDS[field].label}:</span> {message}
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                )}

                                <div className="space-y-10">
                                    {sections.map((section) => (
                                        <section
                                            key={section.id}
                                            id={sectionDomId(section.id)}
                                            aria-labelledby={`${sectionDomId(section.id)}-title`}
                                            className="scroll-mt-4"
                                        >
                                            <SectionHeader
                                                icon={section.icon}
                                                title={section.label}
                                                titleId={`${sectionDomId(section.id)}-title`}
                                                description={section.description}
                                            />
                                            {section.id === "personal" && (
                                                <PersonalInfo {...sectionProps} readOnlyIdentity={selfOnly} />
                                            )}
                                            {section.id === "kin" && <NextOfKinInfo {...sectionProps} />}
                                            {section.id === "employment" && (
                                                <EmploymentInfo
                                                    {...sectionProps}
                                                    canChangeRole={isAdmin}
                                                    departments={departments}
                                                    managers={managerOptions}
                                                />
                                            )}
                                            {section.id === "emergency" && <EmergencyInfo {...sectionProps} />}
                                            {section.id === "account" && <PayrollAndBank {...sectionProps} />}
                                        </section>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="items-center sm:justify-between">
                            <div className="hidden items-center gap-3 sm:flex">
                                <span
                                    className={cn(
                                        "inline-flex items-center gap-2 text-xs",
                                        isDirty ? "font-medium text-foreground" : "text-slate-500"
                                    )}
                                    aria-live="polite"
                                >
                                    <span
                                        className={cn("h-2 w-2 rounded-full", isDirty ? "bg-amber-500" : "bg-slate-300")}
                                        aria-hidden="true"
                                    />
                                    {isDirty ? `${plural(changedCount, "unsaved change")}` : "No changes yet"}
                                </span>
                                {isDirty && (
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        disabled={isPending}
                                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-foreground"
                                    >
                                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                        Undo all
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                <Button type="button" variant="outline" onClick={requestClose} disabled={isPending}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isPending || !isDirty}>
                                    {isPending ? <ButtonLoader text="Saving…" /> : "Save changes"}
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
                title="Discard unsaved changes?"
                description={`You have ${plural(changedCount, "unsaved change")}. If you leave now they will be lost.`}
                cancelLabel="Keep editing"
                confirmLabel="Discard changes"
                onConfirm={() => onOpenChange(false)}
            />
        </>
    );
};

export default EmployeeEditModal;
