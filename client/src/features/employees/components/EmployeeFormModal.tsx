import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { BadgeCheck, CalendarClock, Clock, GraduationCap, KeyRound, Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import PersonAvatar from "@/components/common/PersonAvatar";
import { cn } from "@/lib/utils";

import { EMPLOYMENT_TYPE_OPTIONS, isFixedTerm } from "../constants/employeeProfile";
import { useCreateEmployee } from "../hooks/useCreateEmployee";
import NewEmployeeCredentials, { type CreatedEmployee } from "./NewEmployeeCredentials";
import EmploymentTypeBadge from "./EmploymentTypeBadge";
import { Field, FieldGroup } from "./EditEmployeeModal/FormParts";
import { inputClass, selectClass } from "./EditEmployeeModal/formStyles";
import { GENDER_OPTIONS } from "../utils/gender";
import type { EmploymentType } from "../types/employee.types";

const typeIcons: Record<EmploymentType, typeof BadgeCheck> = {
    "full-time": BadgeCheck,
    "part-time": Clock,
    contract: CalendarClock,
    intern: GraduationCap,
};

// Mirrors the server's createEmployeeSchema so most mistakes are caught before sending.
const schema = z
    .object({
        employment_type: z.enum(["full-time", "part-time", "contract", "intern"]),
        first_name: z.string().trim().min(2, "At least 2 characters"),
        last_name: z.string().trim().min(2, "At least 2 characters"),
        email: z.email("Enter a valid email address"),
        phone: z.string().trim().optional(),
        job_title: z.string().trim().optional(),
        gender: z.enum(["", "female", "male", "prefer_not_to_say"]),
        hire_date: z.string().min(1, "Select the start date"),
        contract_end_date: z.string().optional(),
    })
    .superRefine((value, ctx) => {
        if (!isFixedTerm(value.employment_type)) return;

        if (!value.contract_end_date) {
            ctx.addIssue({ code: "custom", path: ["contract_end_date"], message: "Select the end date" });
        } else if (value.hire_date && value.contract_end_date <= value.hire_date) {
            ctx.addIssue({
                code: "custom",
                path: ["contract_end_date"],
                message: "Must be after the start date",
            });
        }
    });

type FormValues = z.infer<typeof schema>;

const defaults: FormValues = {
    employment_type: "full-time",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    job_title: "",
    gender: "",
    hire_date: "",
    contract_end_date: "",
};

/* "Add employee" dialog: pick the employment type first, then the details it needs. */
const EmployeeFormModal = () => {
    const [open, setOpen] = useState(false);
    const [created, setCreated] = useState<CreatedEmployee | null>(null);
    const { isPending, mutateAsync } = useCreateEmployee();

    const {
        register,
        handleSubmit,
        control,
        reset,
        setError,
        setValue,
        formState: { errors },
    } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });

    const employmentType = useWatch({ control, name: "employment_type" });
    const hireDate = useWatch({ control, name: "hire_date" });
    const firstName = useWatch({ control, name: "first_name" });
    const lastName = useWatch({ control, name: "last_name" });
    const jobTitle = useWatch({ control, name: "job_title" });
    const fixedTerm = isFixedTerm(employmentType);
    const termLabel = employmentType === "intern" ? "Internship end date" : "Contract end date";

    const handleOpenChange = (next: boolean) => {
        if (isPending) return;
        if (!next) {
            reset(defaults); // start clean next time
            setCreated(null);
        }
        setOpen(next);
    };

    const onSubmit = async (values: FormValues) => {
        try {
            const response = await mutateAsync({
                first_name: values.first_name,
                last_name: values.last_name,
                email: values.email,
                phone: values.phone || undefined,
                job_title: values.job_title || undefined,
                gender: values.gender || undefined,
                hire_date: values.hire_date,
                employment_type: values.employment_type,
                contract_end_date: fixedTerm ? values.contract_end_date : undefined,
            });

            reset(defaults);
            setCreated({
                id: response.data.id,
                name: `${values.first_name} ${values.last_name}`,
                email: values.email,
                temporaryPassword: response.temporaryPassword,
            });
        } catch (error) {
            const data = axios.isAxiosError(error) ? error.response?.data : undefined;
            const fieldErrors = data?.detail?.fieldErrors as Record<string, string[]> | undefined;

            // Show the server's field errors next to the matching inputs.
            let placed = false;
            for (const [field, messages] of Object.entries(fieldErrors ?? {})) {
                if (field in defaults && messages?.[0]) {
                    setError(field as FieldPath<FormValues>, { message: messages[0] });
                    placed = true;
                }
            }

            if (data?.code === "EMPLOYEE_ALREADY_EXISTS" || data?.status === 409) {
                setError("email", { message: "An employee with this email already exists" });
                placed = true;
            }

            toast.error(placed ? "Please fix the highlighted fields" : data?.message || "Couldn't add the employee. Please try again.");
        }
    };


    const fieldErrors: Partial<Record<string, string>> = Object.fromEntries(
        Object.entries(errors).map(([name, error]) => [name, error?.message])
    );
    const field = { errors: fieldErrors };
    const controlProps = (name: keyof FormValues) => ({
        id: `new-employee-${name}`,
        className: inputClass,
        "aria-invalid": errors[name] ? true : undefined,
        "aria-describedby": errors[name] ? `new-employee-${name}-error` : undefined,
    });

    const previewName = [firstName, lastName].filter(Boolean).join(" ").trim();

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button size="lg" className="px-3.5">
                    <UserPlus aria-hidden="true" />
                    Add employee
                </Button>
            </DialogTrigger>

            <DialogContent size="lg" className="max-w-2xl">
                {created ? (
                    <NewEmployeeCredentials
                        employee={created}
                        onAddAnother={() => setCreated(null)}
                        onDone={() => handleOpenChange(false)}
                    />
                ) : (
                    <>
                        {/* Live preview of who is being added */}
                        <div className="flex items-center gap-4 border-b border-slate-200 px-6 py-5 pr-16">
                            {previewName ? (
                                <PersonAvatar firstName={firstName} lastName={lastName} size="lg" className="ring-4 ring-slate-100" />
                            ) : (
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-4 ring-slate-100">
                                    <UserPlus className="h-5 w-5" aria-hidden="true" />
                                </span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">New employee</p>
                                <DialogTitle className="truncate text-lg font-semibold text-foreground">
                                    {previewName || "Add employee"}
                                </DialogTitle>
                                <DialogDescription className="mt-0.5 truncate text-xs text-slate-500">
                                    {jobTitle?.trim() ||
                                        "Create their profile. Department, salary and documents can be added afterwards."}
                                </DialogDescription>
                            </div>
                            <EmploymentTypeBadge type={employmentType} showFullTime className="hidden shrink-0 sm:inline-flex" />
                        </div>

                        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col">
                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/40 px-4 py-5 sm:px-6">
                                {/* Employment type */}
                                <div className="rounded-xl border border-slate-200 bg-white">
                                    <div className="border-b border-slate-100 px-5 py-3">
                                        <h4 id="new-employee-type-label" className="text-[13px] font-semibold text-foreground">
                                            Employment type
                                        </h4>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Contract and intern staff need an end date.
                                        </p>
                                    </div>
                                    <div
                                        role="radiogroup"
                                        aria-labelledby="new-employee-type-label"
                                        className="grid grid-cols-2 gap-2 p-5 sm:grid-cols-4"
                                    >
                                        {EMPLOYMENT_TYPE_OPTIONS.map((option) => {
                                            const Icon = typeIcons[option.value];
                                            const selected = employmentType === option.value;
                                            return (
                                                <label
                                                    key={option.value}
                                                    className={cn(
                                                        "flex cursor-pointer flex-col items-start gap-1 rounded-lg border px-3 py-2.5 transition-colors has-focus-visible:ring-4 has-focus-visible:ring-primary/10",
                                                        selected
                                                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                                                    )}
                                                >
                                                    <input
                                                        type="radio"
                                                        value={option.value}
                                                        className="sr-only"
                                                        {...register("employment_type", {
                                                            onChange: (event) => {
                                                                if (!isFixedTerm(event.target.value)) setValue("contract_end_date", "");
                                                            },
                                                        })}
                                                    />
                                                    <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                                                        <Icon
                                                            className={cn("h-4 w-4", selected ? "text-primary" : "text-slate-400")}
                                                            aria-hidden="true"
                                                        />
                                                        {option.label}
                                                    </span>
                                                    <span className="text-[11px] leading-snug text-slate-500">{option.description}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>

                                <FieldGroup title="Identity & contact">
                                    <Field name="first_name" id="new-employee-first_name" label="First name" required {...field}>
                                        <input {...controlProps("first_name")} autoComplete="off" placeholder="e.g. Amaka" {...register("first_name")} />
                                    </Field>
                                    <Field name="last_name" id="new-employee-last_name" label="Last name" required {...field}>
                                        <input {...controlProps("last_name")} autoComplete="off" placeholder="e.g. Ngozi" {...register("last_name")} />
                                    </Field>
                                    <Field
                                        name="email"
                                        id="new-employee-email"
                                        label="Personal email"
                                        required
                                        hint="They sign in with this email."
                                        {...field}
                                    >
                                        <input
                                            {...controlProps("email")}
                                            type="email"
                                            autoComplete="off"
                                            placeholder="name@example.com"
                                            {...register("email")}
                                        />
                                    </Field>
                                    <Field name="phone" id="new-employee-phone" label="Phone" {...field}>
                                        <input {...controlProps("phone")} type="tel" placeholder="+234 800 000 0000" {...register("phone")} />
                                    </Field>
                                    <Field name="gender" id="new-employee-gender" label="Gender" hint="Some leave types depend on it." {...field}>
                                        <select {...controlProps("gender")} className={selectClass} {...register("gender")}>
                                            <option value="">Not recorded</option>
                                            {GENDER_OPTIONS.map((option) => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </Field>
                                </FieldGroup>

                                <FieldGroup title="Role & dates">
                                    <Field name="job_title" id="new-employee-job_title" label="Job title" className="sm:col-span-2" {...field}>
                                        <input {...controlProps("job_title")} placeholder="e.g. Marketing Associate" {...register("job_title")} />
                                    </Field>
                                    <Field
                                        name="hire_date"
                                        id="new-employee-hire_date"
                                        label="Start date"
                                        required
                                        hint="Probation is set to 6 months from this date."
                                        {...field}
                                    >
                                        <input {...controlProps("hire_date")} type="date" {...register("hire_date")} />
                                    </Field>
                                    {fixedTerm ? (
                                        <Field
                                            name="contract_end_date"
                                            id="new-employee-contract_end_date"
                                            label={termLabel}
                                            required
                                            hint="HR and the line manager are reminded before this date."
                                            {...field}
                                        >
                                            <input
                                                {...controlProps("contract_end_date")}
                                                type="date"
                                                min={hireDate || undefined}
                                                {...register("contract_end_date")}
                                            />
                                        </Field>
                                    ) : (
                                        <div className="hidden sm:block" aria-hidden="true" />
                                    )}
                                </FieldGroup>

                                <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-500">
                                    <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    A temporary password is created for them. You'll see it once, on the next screen.
                                </p>
                            </div>

                            <DialogFooter className="items-center sm:justify-between">
                                <p className="hidden text-xs text-slate-500 sm:block">
                                    <span className="text-red-600" aria-hidden="true">*</span> Required
                                </p>
                                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => handleOpenChange(false)}
                                        disabled={isPending}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={isPending}>
                                        {isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
                                        {isPending ? "Adding…" : "Add employee"}
                                    </Button>
                                </div>
                            </DialogFooter>
                        </form>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default EmployeeFormModal;
