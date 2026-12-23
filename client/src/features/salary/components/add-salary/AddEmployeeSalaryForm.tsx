import { useState } from "react";
import type { EmployeeWithSalary } from "../../types/salary.types";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import {
    CalendarIcon,
    Check,
    ChevronsUpDown,
    Loader2,
    ArrowLeft,
    ArrowRight,
    UserRound,
} from "lucide-react";
import PersonAvatar from "@/components/common/PersonAvatar";
import { EarningsStep, Field, FormSteps, MoneyInput, PayPreview, PersonCard, type EarningRow } from "../shared/SalaryFormParts";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Dialog,
    DialogBody,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";
import { useCreateEmployeeSalary } from "../../hooks/useCreateEmployeeSalary";
import { useGetEmployeesWithSalary } from "../../hooks/useGetEmployeesWithSalary";

const VAAD_BLUE = "#1078A9";

type AdditionalEarningFrequency = "MONTHLY" | "ANNUAL" | "ONE_TIME";
type CalculationBaseType =
    | "BASIC_SALARY"
    | "GROSS_SALARY"
    | "HOUSING_ALLOWANCE"
    | "TRANSPORT_ALLOWANCE"
    | "MEDICAL_ALLOWANCE"
    | "MEAL_ALLOWANCE"
    | "WARDROBE_ALLOWANCE"
    | "CUSTOM_AMOUNT";

const calculationBaseOptions: { value: CalculationBaseType; label: string }[] = [
    { value: "GROSS_SALARY", label: "Gross Salary" },
    { value: "BASIC_SALARY", label: "Basic Salary" },
    { value: "HOUSING_ALLOWANCE", label: "Housing Allowance" },
    { value: "TRANSPORT_ALLOWANCE", label: "Transport Allowance" },
    { value: "MEDICAL_ALLOWANCE", label: "Medical Allowance" },
    { value: "MEAL_ALLOWANCE", label: "Meal Allowance" },
    { value: "WARDROBE_ALLOWANCE", label: "Wardrobe Allowance" },
    { value: "CUSTOM_AMOUNT", label: "Custom Amount" },
];

const additionalEarningSchema = z
    .object({
        name: z.string().trim().min(1, "Earning name is required"),
        calculationType: z.enum(["FIXED", "PERCENTAGE"]),
        amount: z.coerce.number().finite().min(0).optional(),
        percentage: z.coerce.number().finite().gt(0).max(100).optional(),
        calculationBaseType: z
            .enum([
                "BASIC_SALARY",
                "GROSS_SALARY",
                "HOUSING_ALLOWANCE",
                "TRANSPORT_ALLOWANCE",
                "MEDICAL_ALLOWANCE",
                "MEAL_ALLOWANCE",
                "WARDROBE_ALLOWANCE",
                "CUSTOM_AMOUNT",
            ])
            .optional(),
        calculationBase: z.coerce.number().finite().positive().optional(),
        frequency: z.enum(["MONTHLY", "ANNUAL", "ONE_TIME"]),
    })
    .superRefine((earning, ctx) => {
        if (earning.calculationType === "FIXED") {
            if (earning.amount == null || !Number.isFinite(earning.amount)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["amount"],
                    message: "Enter a valid earning amount",
                });
            }
            return;
        }

        if (earning.percentage == null || !Number.isFinite(earning.percentage)) {
            ctx.addIssue({
                code: "custom",
                path: ["percentage"],
                message: "Enter a percentage between 0 and 100",
            });
        }

        if (!earning.calculationBaseType) {
            ctx.addIssue({
                code: "custom",
                path: ["calculationBaseType"],
                message: "Select a calculation base",
            });
        }

        if (
            earning.calculationBaseType === "CUSTOM_AMOUNT" &&
            (earning.calculationBase == null ||
                !Number.isFinite(earning.calculationBase) ||
                earning.calculationBase <= 0)
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["calculationBase"],
                message: "Enter a valid custom calculation base",
            });
        }
    });

const salaryFormSchema = z.object({
    employeeId: z.string().uuid("Please select an employee"),
    annualBaseSalary: z.coerce
        .number()
        .finite("Enter a valid salary amount")
        .positive("Annual base salary must be greater than zero"),
    effectiveDate: z.string().min(1, "Effective date is required"),
    paye: z.coerce
        .number()
        .finite("Enter a valid PAYE amount")
        .min(0, "PAYE cannot be negative"),
    additionalEarnings: z.array(additionalEarningSchema).default([]),
});

type SalaryFormInput = z.input<typeof salaryFormSchema>;
type SalaryFormValues = z.output<typeof salaryFormSchema>;

type EarningDraft = {
    name: string;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: string;
    percentage: string;
    calculationBaseType: CalculationBaseType | "";
    calculationBase: string;
    frequency: AdditionalEarningFrequency;
};

interface AddEmployeeSalaryFormProps {
    onSuccess: () => void;
    onCancel: () => void;
    employee?: EmployeeWithSalary;
}

const inputClassName =
    "border-gray-200 bg-white shadow-none focus-visible:border-[#1078A9] focus-visible:ring-2 focus-visible:ring-[#1078A9]/10";

const selectClassName =
    "flex h-9 w-full rounded-md border border-gray-200 bg-white px-3 py-1 text-sm shadow-none outline-none focus-visible:border-[#1078A9] focus-visible:ring-2 focus-visible:ring-[#1078A9]/10";

const emptyEarningDraft: EarningDraft = {
    name: "",
    calculationType: "FIXED",
    amount: "",
    percentage: "",
    calculationBaseType: "BASIC_SALARY",
    calculationBase: "",
    frequency: "MONTHLY",
};

const formatCurrency = (amount: number) =>
    `₦${amount.toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const AddEmployeeSalaryForm = ({
    onSuccess,
    onCancel,
    employee,
}: AddEmployeeSalaryFormProps) => {
    const createSalaryMutation = useCreateEmployeeSalary();

    // Wizard
    const [currentStep, setCurrentStep] = useState<1 | 2>(1);

    // Employee dropdown
    const [employeeOpen, setEmployeeOpen] = useState(false);
    const [employeeSearch, setEmployeeSearch] = useState("");
    const [employeePage, setEmployeePage] = useState(1);

    const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithSalary | null>(employee ?? null);

    // Date picker
    const [datePickerOpen, setDatePickerOpen] = useState(false);

    // Earning dialog
    const [earningDialogOpen, setEarningDialogOpen] = useState(false);
    const [editingEarningIndex, setEditingEarningIndex] = useState<
        number | null
    >(null);
    const [earningDraft, setEarningDraft] =
        useState<EarningDraft>(emptyEarningDraft);
    const [earningDraftErrors, setEarningDraftErrors] = useState<
        Record<string, string>
    >({});

    // Fetch employees
    const {
        data: employeesResponse,
        isLoading: isLoadingEmployees,
        isFetching: isFetchingEmployees,
        isError: isEmployeesError,
    } = useGetEmployeesWithSalary({
        page: employeePage,
        search: employeeSearch.trim() || undefined,
        salaryStatus: "NOT_CONFIGURED",
    });

    const employees = employeesResponse?.data ?? [];
    const pagination = employeesResponse?.pagination;

    // Form
    const {
        register,
        control,
        handleSubmit,
        trigger,
        setError,
        formState: { errors },
        reset,
    } = useForm<SalaryFormInput, unknown, SalaryFormValues>({
        resolver: zodResolver(salaryFormSchema),
        defaultValues: {
            employeeId: employee?.employeeId ?? "",
            annualBaseSalary: "",
            effectiveDate: format(new Date(), "yyyy-MM-dd"),
            paye: "",
            additionalEarnings: [],
        },
    });

    // Additional earnings
    const {
        fields: earningFields,
        append: appendEarning,
        update: updateEarning,
        remove: removeEarning,
    } = useFieldArray({
        control,
        name: "additionalEarnings",
    });

    const additionalEarnings = useWatch({ control, name: "additionalEarnings" });
    const annualBaseSalary = Number(
        useWatch({ control, name: "annualBaseSalary" }) ?? 0
    ) || 0;
    const payeValue = Number(useWatch({ control, name: "paye" }) ?? 0) || 0;

    // Employee selection
    const handleEmployeeSelect = (
        selected: EmployeeWithSalary,
        onChange: (value: string) => void
    ) => {
        onChange(selected.employeeId);

        setSelectedEmployee(selected);

        setEmployeeOpen(false);
        setEmployeeSearch("");
        setEmployeePage(1);
    };

    // Open a blank earning dialog
    const handleAddEarning = () => {
        setEditingEarningIndex(null);
        setEarningDraft(emptyEarningDraft);
        setEarningDraftErrors({});
        setEarningDialogOpen(true);
    };

    // Open an existing earning for editing
    const handleEditEarning = (index: number) => {
        const earning = additionalEarnings?.[index];

        if (!earning) return;

        setEditingEarningIndex(index);
        setEarningDraft({
            name: earning.name,
            calculationType: earning.calculationType,
            amount: earning.amount != null ? String(earning.amount) : "",
            percentage:
                earning.percentage != null
                    ? String(earning.percentage)
                    : "",
            calculationBaseType:
                earning.calculationBaseType ?? "BASIC_SALARY",
            calculationBase:
                earning.calculationBase != null
                    ? String(earning.calculationBase)
                    : "",
            frequency: earning.frequency,
        });
        setEarningDraftErrors({});
        setEarningDialogOpen(true);
    };

    // Save earning from the compact dialog
    const handleSaveEarning = () => {
        const result = additionalEarningSchema.safeParse({
            name: earningDraft.name,
            calculationType: earningDraft.calculationType,
            amount:
                earningDraft.amount.trim() === ""
                    ? undefined
                    : Number(earningDraft.amount),
            percentage:
                earningDraft.percentage.trim() === ""
                    ? undefined
                    : Number(earningDraft.percentage),
            calculationBaseType:
                earningDraft.calculationBaseType || undefined,
            calculationBase:
                earningDraft.calculationBase.trim() === ""
                    ? undefined
                    : Number(earningDraft.calculationBase),
            frequency: earningDraft.frequency,
        });

        if (!result.success) {
            const nextErrors: Record<string, string> = {};

            result.error.issues.forEach((issue) => {
                const field = String(issue.path[0]);

                if (!nextErrors[field]) {
                    nextErrors[field] = issue.message;
                }
            });

            setEarningDraftErrors(nextErrors);
            return;
        }

        if (editingEarningIndex !== null) {
            updateEarning(editingEarningIndex, result.data);
        } else {
            appendEarning(result.data);
        }

        setEarningDialogOpen(false);
        setEarningDraft(emptyEarningDraft);
        setEditingEarningIndex(null);
        setEarningDraftErrors({});
    };

    // Continue to Step 2 after validating Step 1
    const handleContinue = async () => {
        const isValid = await trigger([
            "employeeId",
            "annualBaseSalary",
            "effectiveDate",
            "paye",
        ]);

        if (!isValid) return;
        if (payeValue > annualBaseSalary / 12) {
            setError("paye", { message: "PAYE can't be more than the monthly gross." });
            return;
        }
        setCurrentStep(2);
    };

    // Return to Step 1
    const handleBack = () => {
        setCurrentStep(1);
    };

    // Submit salary
    const onSubmit = (values: SalaryFormValues) => {
        const { employeeId, additionalEarnings, ...salaryDetails } = values;

        const payload = {
            ...salaryDetails,
            additionalEarnings: additionalEarnings.map((earning) => {
                if (earning.calculationType === "FIXED") {
                    return {
                        name: earning.name,
                        calculationType: "FIXED" as const,
                        amount: earning.amount!,
                        frequency: earning.frequency,
                    };
                }

                return {
                    name: earning.name,
                    calculationType: "PERCENTAGE" as const,
                    percentage: earning.percentage!,
                    calculationBaseType: earning.calculationBaseType!,
                    ...(earning.calculationBaseType === "CUSTOM_AMOUNT"
                        ? { calculationBase: earning.calculationBase! }
                        : {}),
                    frequency: earning.frequency,
                };
            }),
        };

        createSalaryMutation.mutate(
            {
                employeeId,
                payload,
            },
            {
                onSuccess: () => {
                    reset();
                    setSelectedEmployee(null);
                    setEmployeeSearch("");
                    setEmployeePage(1);
                    setEmployeeOpen(false);
                    setDatePickerOpen(false);
                    setCurrentStep(1);
                    setEarningDialogOpen(false);
                    setEarningDraft(emptyEarningDraft);
                    setEditingEarningIndex(null);

                    onSuccess();
                },
            }
        );
    };

    const annualComponentShares: Record<Exclude<CalculationBaseType, "CUSTOM_AMOUNT">, number> = {
        GROSS_SALARY: 1,
        BASIC_SALARY: 0.22,
        HOUSING_ALLOWANCE: 0.2,
        TRANSPORT_ALLOWANCE: 0.2,
        MEDICAL_ALLOWANCE: 0.18,
        MEAL_ALLOWANCE: 0.1,
        WARDROBE_ALLOWANCE: 0.1,
    };

    const selectedAnnualBase =
        earningDraft.calculationBaseType === "CUSTOM_AMOUNT"
            ? Number(earningDraft.calculationBase)
            : earningDraft.calculationBaseType
                ? annualBaseSalary * annualComponentShares[earningDraft.calculationBaseType]
                : 0;

    const selectedCalculationBase =
        earningDraft.calculationBaseType === "CUSTOM_AMOUNT"
            ? selectedAnnualBase
            : earningDraft.frequency === "ANNUAL"
                ? selectedAnnualBase
                : selectedAnnualBase / 12;

    const estimatedAmount =
        earningDraft.calculationType === "PERCENTAGE" &&
            Number(earningDraft.percentage) > 0 &&
            selectedCalculationBase > 0
            ? (selectedCalculationBase * Number(earningDraft.percentage)) / 100
            : null;

    const selectedBaseLabel = calculationBaseOptions.find(
        (option) => option.value === earningDraft.calculationBaseType
    )?.label;

    return (
        <>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    if (currentStep === 1) {
                        void handleContinue();
                        return;
                    }
                    void handleSubmit(onSubmit)(event);
                }}
                className="flex min-h-0 flex-1 flex-col"
            >
                <DialogBody className="space-y-5">
                    <FormSteps step={currentStep} labels={["Pay details", "Extra earnings"]} />

                    {currentStep === 1 && (
                        <div className="space-y-4">
                            <Field label="Employee" htmlFor="employeeId" error={errors.employeeId?.message}>
                                {employee ? (
                                    <PersonCard person={employee} />
                                ) : (
                                    <Controller
                                        name="employeeId"
                                        control={control}
                                        render={({ field }) => (
                                            <Popover open={employeeOpen} onOpenChange={setEmployeeOpen}>
                                                <PopoverTrigger asChild>
                                                    <button
                                                        id="employeeId"
                                                        type="button"
                                                        role="combobox"
                                                        aria-expanded={employeeOpen}
                                                        className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-slate-300 focus-visible:border-[#1078A9] focus-visible:ring-2 focus-visible:ring-[#1078A9]/15 focus-visible:outline-none"
                                                    >
                                                        {selectedEmployee ? (
                                                            <>
                                                                <PersonAvatar firstName={selectedEmployee.firstName} lastName={selectedEmployee.lastName} avatarUrl={selectedEmployee.avatarUrl} size="sm" />
                                                                <span className="min-w-0 flex-1">
                                                                    <span className="block truncate text-sm font-medium text-slate-900">{selectedEmployee.employeeName}</span>
                                                                    <span className="block truncate text-xs text-slate-500">{selectedEmployee.jobTitle ?? selectedEmployee.employeeCode ?? "No job title"}</span>
                                                                </span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                                                    <UserRound className="size-4" />
                                                                </span>
                                                                <span className="flex-1 text-sm text-slate-500">Choose a person without a salary</span>
                                                            </>
                                                        )}
                                                        <ChevronsUpDown className="size-4 shrink-0 text-slate-400" />
                                                    </button>
                                                </PopoverTrigger>
                                                <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
                                                    <Command shouldFilter={false}>
                                                        <CommandInput
                                                            placeholder="Search people…"
                                                            value={employeeSearch}
                                                            onValueChange={(value) => {
                                                                setEmployeeSearch(value);
                                                                setEmployeePage(1);
                                                            }}
                                                        />
                                                        <CommandList>
                                                            {isLoadingEmployees || isFetchingEmployees ? (
                                                                <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                                                                    <Loader2 className="size-4 animate-spin" /> Searching…
                                                                </div>
                                                            ) : isEmployeesError ? (
                                                                <div className="py-6 text-center text-sm text-destructive">Couldn't load people.</div>
                                                            ) : (
                                                                <>
                                                                    <CommandEmpty>Everyone already has a salary.</CommandEmpty>
                                                                    <CommandGroup>
                                                                        {employees.map((item) => (
                                                                            <CommandItem key={item.employeeId} value={item.employeeId} onSelect={() => handleEmployeeSelect(item, field.onChange)} className="cursor-pointer gap-3">
                                                                                <PersonAvatar firstName={item.firstName} lastName={item.lastName} avatarUrl={item.avatarUrl} size="sm" />
                                                                                <span className="min-w-0 flex-1">
                                                                                    <span className="block truncate font-medium">{item.employeeName}</span>
                                                                                    <span className="block truncate text-xs text-slate-500">{item.jobTitle ?? item.employeeCode ?? "No job title"}</span>
                                                                                </span>
                                                                                <Check className={cn("size-4", field.value === item.employeeId ? "opacity-100" : "opacity-0")} />
                                                                            </CommandItem>
                                                                        ))}
                                                                    </CommandGroup>
                                                                </>
                                                            )}
                                                        </CommandList>
                                                        {pagination && pagination.totalPages > 1 && (
                                                            <div className="flex items-center justify-between border-t border-slate-100 p-2 text-xs text-slate-500">
                                                                Page {pagination.page} of {pagination.totalPages}
                                                                <div className="flex gap-1">
                                                                    <Button type="button" variant="ghost" size="sm" disabled={!pagination.hasPreviousPage || isFetchingEmployees} onClick={() => setEmployeePage((p) => Math.max(1, p - 1))}>
                                                                        Previous
                                                                    </Button>
                                                                    <Button type="button" variant="ghost" size="sm" disabled={!pagination.hasNextPage || isFetchingEmployees} onClick={() => setEmployeePage((p) => p + 1)}>
                                                                        Next
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </Command>
                                                </PopoverContent>
                                            </Popover>
                                        )}
                                    />
                                )}
                            </Field>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Annual base salary" htmlFor="annualBaseSalary" error={errors.annualBaseSalary?.message}>
                                    <MoneyInput id="annualBaseSalary" placeholder="e.g. 6,000,000" autoFocus={Boolean(employee)} {...register("annualBaseSalary")} />
                                </Field>
                                <Field label="Monthly PAYE" htmlFor="paye" error={errors.paye?.message} hint="Tax taken from each month's pay.">
                                    <MoneyInput id="paye" placeholder="0" {...register("paye")} />
                                </Field>
                                <Field label="Starts on" htmlFor="effectiveDate" error={errors.effectiveDate?.message} hint="Pay is split by day if this falls mid-month." className="sm:col-span-2">
                                    <Controller
                                        name="effectiveDate"
                                        control={control}
                                        render={({ field }) => (
                                            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                                                <PopoverTrigger asChild>
                                                    <Button id="effectiveDate" type="button" variant="outline" className="h-10 w-full justify-start font-normal">
                                                        <CalendarIcon className="size-4 text-slate-400" />
                                                        {field.value ? format(new Date(`${field.value}T12:00:00`), "EEEE, d MMMM yyyy") : "Pick a date"}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                    <Calendar
                                                        mode="single"
                                                        selected={field.value ? new Date(`${field.value}T12:00:00`) : undefined}
                                                        onSelect={(date) => {
                                                            if (date) {
                                                                field.onChange(format(date, "yyyy-MM-dd"));
                                                                setDatePickerOpen(false);
                                                            }
                                                        }}
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        )}
                                    />
                                </Field>
                            </div>

                            <PayPreview annual={annualBaseSalary} paye={payeValue} />
                        </div>
                    )}

                    {currentStep === 2 && (
                        <EarningsStep
                            rows={earningFields.map((f, i) => ({ key: f.id, earning: additionalEarnings?.[i] as EarningRow | undefined }))}
                            onAdd={handleAddEarning}
                            onEdit={handleEditEarning}
                            onRemove={removeEarning}
                        />
                    )}
                </DialogBody>

                <DialogFooter className="flex-row items-center justify-between sm:justify-between">
                    {currentStep === 2 ? (
                        <Button type="button" variant="outline" onClick={handleBack}>
                            <ArrowLeft className="size-4" /> Back
                        </Button>
                    ) : (
                        <Button type="button" variant="ghost" onClick={onCancel}>
                            Cancel
                        </Button>
                    )}
                    {currentStep === 1 ? (
                        <Button type="button" onClick={() => void handleContinue()} className="min-w-28">
                            Continue <ArrowRight className="size-4" />
                        </Button>
                    ) : (
                        <Button type="submit" disabled={createSalaryMutation.isPending} className="min-w-32">
                            {createSalaryMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                            {createSalaryMutation.isPending ? "Saving…" : "Save salary"}
                        </Button>
                    )}
                </DialogFooter>
            </form>

            {/* Small Add/Edit Earning Dialog */}
            <Dialog
                open={earningDialogOpen}
                onOpenChange={(open) => {
                    setEarningDialogOpen(open);

                    if (!open) {
                        setEarningDraftErrors({});
                        setEditingEarningIndex(null);
                    }
                }}
            >
                <DialogContent size="sm">
                    <DialogHeader>
                        <DialogTitle>
                            {editingEarningIndex !== null
                                ? "Edit earning"
                                : "Add earning"}
                        </DialogTitle>
                        <DialogDescription>
                            Enter the details for this additional earning.
                        </DialogDescription>
                    </DialogHeader>

                    <DialogBody className="space-y-3">
                        {/* Earning name */}
                        <div className="space-y-1.5">
                            <Label htmlFor="earningName" className="text-xs">
                                Earning name
                            </Label>
                            <Input
                                id="earningName"
                                value={earningDraft.name}
                                onChange={(event) => {
                                    setEarningDraft((draft) => ({
                                        ...draft,
                                        name: event.target.value,
                                    }));
                                    setEarningDraftErrors((prev) => ({
                                        ...prev,
                                        name: "",
                                    }));
                                }}
                                placeholder="e.g. Performance Bonus"
                                className={inputClassName}
                            />
                            {earningDraftErrors.name && (
                                <p className="text-xs text-destructive">
                                    {earningDraftErrors.name}
                                </p>
                            )}
                        </div>

                        {/* Calculation type and frequency */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="earningCalculationType"
                                    className="text-xs"
                                >
                                    Calculation
                                </Label>
                                <select
                                    id="earningCalculationType"
                                    className={selectClassName}
                                    value={earningDraft.calculationType}
                                    onChange={(event) => {
                                        setEarningDraft((draft) => ({
                                            ...draft,
                                            calculationType: event.target
                                                .value as
                                                | "FIXED"
                                                | "PERCENTAGE",
                                            amount: "",
                                            percentage: "",
                                            calculationBaseType: "BASIC_SALARY",
                                            calculationBase: "",
                                        }));
                                        setEarningDraftErrors({});
                                    }}
                                >
                                    <option value="FIXED">Fixed amount</option>
                                    <option value="PERCENTAGE">
                                        Percentage
                                    </option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="earningFrequency"
                                    className="text-xs"
                                >
                                    Frequency
                                </Label>
                                <select
                                    id="earningFrequency"
                                    className={selectClassName}
                                    value={earningDraft.frequency}
                                    onChange={(event) =>
                                        setEarningDraft((draft) => ({
                                            ...draft,
                                            frequency: event.target
                                                .value as EarningDraft["frequency"],
                                        }))
                                    }
                                >
                                    <option value="MONTHLY">Monthly</option>
                                    <option value="ANNUAL">Annual</option>
                                    <option value="ONE_TIME">One time</option>
                                </select>
                            </div>
                        </div>

                        {earningDraft.calculationType === "FIXED" ? (
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="earningAmount"
                                    className="text-xs"
                                >
                                    Amount (₦)
                                </Label>
                                <Input
                                    id="earningAmount"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={earningDraft.amount}
                                    onChange={(event) => {
                                        setEarningDraft((draft) => ({
                                            ...draft,
                                            amount: event.target.value,
                                        }));
                                        setEarningDraftErrors((prev) => ({
                                            ...prev,
                                            amount: "",
                                        }));
                                    }}
                                    placeholder="e.g. 50000"
                                    className={inputClassName}
                                />
                                {earningDraftErrors.amount && (
                                    <p className="text-xs text-destructive">
                                        {earningDraftErrors.amount}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="space-y-1.5">
                                    <Label htmlFor="calculationBaseType" className="text-xs">
                                        Calculate percentage from
                                    </Label>
                                    <select
                                        id="calculationBaseType"
                                        className={selectClassName}
                                        value={earningDraft.calculationBaseType}
                                        onChange={(event) => {
                                            setEarningDraft((draft) => ({
                                                ...draft,
                                                calculationBaseType: event.target.value as CalculationBaseType,
                                                calculationBase: "",
                                            }));
                                            setEarningDraftErrors((prev) => ({
                                                ...prev,
                                                calculationBaseType: "",
                                                calculationBase: "",
                                            }));
                                        }}
                                    >
                                        {calculationBaseOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    {earningDraftErrors.calculationBaseType && (
                                        <p className="text-xs text-destructive">
                                            {earningDraftErrors.calculationBaseType}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="earningPercentage" className="text-xs">
                                        Percentage (%)
                                    </Label>
                                    <Input
                                        id="earningPercentage"
                                        type="number"
                                        min="0.01"
                                        max="100"
                                        step="0.01"
                                        value={earningDraft.percentage}
                                        onChange={(event) => {
                                            setEarningDraft((draft) => ({
                                                ...draft,
                                                percentage: event.target.value,
                                            }));
                                            setEarningDraftErrors((prev) => ({
                                                ...prev,
                                                percentage: "",
                                            }));
                                        }}
                                        placeholder="e.g. 10"
                                        className={inputClassName}
                                    />
                                    {earningDraftErrors.percentage && (
                                        <p className="text-xs text-destructive">
                                            {earningDraftErrors.percentage}
                                        </p>
                                    )}
                                </div>

                                {earningDraft.calculationBaseType === "CUSTOM_AMOUNT" && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="calculationBase" className="text-xs">
                                            Custom calculation base (₦)
                                        </Label>
                                        <Input
                                            id="calculationBase"
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            value={earningDraft.calculationBase}
                                            onChange={(event) => {
                                                setEarningDraft((draft) => ({
                                                    ...draft,
                                                    calculationBase: event.target.value,
                                                }));
                                                setEarningDraftErrors((prev) => ({
                                                    ...prev,
                                                    calculationBase: "",
                                                }));
                                            }}
                                            placeholder="Enter custom base amount"
                                            className={inputClassName}
                                        />
                                        {earningDraftErrors.calculationBase && (
                                            <p className="text-xs text-destructive">
                                                {earningDraftErrors.calculationBase}
                                            </p>
                                        )}
                                    </div>
                                )}

                                {estimatedAmount !== null && (
                                    <div className="rounded-md bg-[#1078A9]/5 px-3 py-2">
                                        <p className="text-[11px] text-gray-500">
                                            Estimated {earningDraft.frequency.toLowerCase().replace("_", " ")} earning amount
                                        </p>
                                        <p className="text-sm font-semibold text-[#1078A9]">
                                            {formatCurrency(estimatedAmount)}
                                        </p>
                                        <p className="mt-0.5 text-[10px] text-gray-500">
                                            {earningDraft.calculationBaseType === "CUSTOM_AMOUNT"
                                                ? "Based on your custom calculation amount."
                                                : `Based on ${selectedBaseLabel ?? "the selected salary component"}.`}
                                            {" "}The server calculates the final amount.
                                        </p>
                                    </div>
                                )}
                            </>
                        )}

                    </DialogBody>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEarningDialogOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            size="sm"
                            onClick={handleSaveEarning}
                            className="text-white hover:opacity-90"
                            style={{ backgroundColor: VAAD_BLUE }}
                        >
                            {editingEarningIndex !== null
                                ? "Save changes"
                                : "Add earning"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default AddEmployeeSalaryForm;