import { useState } from "react";
import { ArrowLeft, Pencil, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PersonAvatar from "@/components/common/PersonAvatar";
import SalaryOverview from "./SalaryOverview";
import SalaryComponents from "./SalaryComponents";
import AdditionalEarnings from "./AdditionalEarnings";
import SalaryHistory from "./salary-history/SalaryHistory";
import SalaryHistoryDetailsModal from "./salary-history/SalaryHistoryDetailsModal";
import { useEmployeeSalary } from "../hooks/useEmployeeSalary";
import type { EmployeeSalaryHistory, EmployeeWithSalary } from "../types/salary.types";

interface SalaryStructureViewProps {
    employee: EmployeeWithSalary;
    onBack: () => void;
    /** Shown when the person has a current salary that can be changed. */
    onReview?: () => void;
    /** Shown when the person has no current salary. */
    onAdd?: () => void;
}

/** One person's pay: who they are, what they earn, how it splits, and how it has changed. */
const SalaryStructureView = ({ employee, onBack, onReview, onAdd }: SalaryStructureViewProps) => {
    const [historyItem, setHistoryItem] = useState<EmployeeSalaryHistory | null>(null);
    const { data, isLoading, isError, refetch } = useEmployeeSalary(employee.employeeId);
    const salary = data?.data ?? null;
    const subtitle = [employee.jobTitle, employee.departments.map((d) => d.name).join(", ")].filter(Boolean).join(" · ");

    return (
        <div className="space-y-5">
            <button
                type="button"
                onClick={onBack}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md text-sm font-medium text-slate-500 transition hover:text-slate-900"
            >
                <ArrowLeft className="size-4" /> All salaries
            </button>

            <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <PersonAvatar firstName={employee.firstName} lastName={employee.lastName} avatarUrl={employee.avatarUrl} size="lg" />
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold text-slate-900">{employee.employeeName}</h2>
                        <p className="truncate text-sm text-slate-500">
                            {subtitle || "No job title"}
                            {employee.employeeCode && <span className="text-slate-400"> · {employee.employeeCode}</span>}
                        </p>
                    </div>
                </div>
                {salary && onReview && (
                    <Button onClick={onReview} className="shrink-0">
                        <Pencil className="size-4" /> Review salary
                    </Button>
                )}
                {!isLoading && !salary && onAdd && (
                    <Button onClick={onAdd} className="shrink-0">
                        <Plus className="size-4" /> Add salary
                    </Button>
                )}
            </header>

            {isLoading ? (
                <div className="grid gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        <Skeleton className="h-64 rounded-2xl" />
                        <Skeleton className="h-72 rounded-2xl" />
                    </div>
                    <Skeleton className="h-64 rounded-2xl" />
                </div>
            ) : isError ? (
                <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
                    Couldn't load this salary.
                    <button type="button" onClick={() => void refetch()} className="font-medium underline">
                        Try again
                    </button>
                </div>
            ) : (
                <div className="grid items-start gap-5 lg:grid-cols-3">
                    <div className="space-y-5 lg:col-span-2">
                        {salary ? (
                            <>
                                <SalaryOverview salary={salary} />
                                <SalaryComponents components={salary.components} />
                                <AdditionalEarnings earnings={salary.additionalEarnings} />
                            </>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                                <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#1078A9]/10 text-[#1078A9]">
                                    <Wallet className="size-5" />
                                </span>
                                <h3 className="mt-4 text-base font-semibold text-slate-900">No current salary</h3>
                                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                                    {employee.employeeName.split(" ")[0]} won't be included in payroll until a salary is set up.
                                </p>
                            </div>
                        )}
                    </div>
                    <div className="lg:sticky lg:top-4">
                        <SalaryHistory employeeId={employee.employeeId} current={salary} onViewDetails={setHistoryItem} />
                    </div>
                </div>
            )}

            <SalaryHistoryDetailsModal open={Boolean(historyItem)} onOpenChange={(open) => !open && setHistoryItem(null)} salary={historyItem} />
        </div>
    );
};

export default SalaryStructureView;
