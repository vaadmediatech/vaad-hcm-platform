import { useState } from "react";
import { ArrowRight, CalendarClock, ChevronLeft, ChevronRight, Eye, MoreHorizontal, Pencil, Plus, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import PersonAvatar from "@/components/common/PersonAvatar";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/lib/utils";
import { useDepartments } from "@/features/departments/hooks/useDepartments";
import { useGetEmployeesWithSalary } from "../../hooks/useGetEmployeesWithSalary";
import type { EmployeeWithSalary, SalaryStatus } from "../../types/salary.types";
import SalaryStructureView from "../SalaryStructureView";
import AddEmployeeSalaryModal from "../add-salary/AddEmployeeSalaryModal";
import ReviewEmployeeSalaryModal from "../review-salary-modal/ReviewEmployeeSalaryModal";

const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const FILTERS: { id: SalaryStatus | "all"; label: string; key: "all" | "active" | "scheduled" | "ended" | "notConfigured" }[] = [
    { id: "all", label: "Everyone", key: "all" },
    { id: "ACTIVE", label: "Paid", key: "active" },
    { id: "NOT_CONFIGURED", label: "No salary", key: "notConfigured" },
    { id: "SCHEDULED", label: "Starts later", key: "scheduled" },
    { id: "ENDED", label: "Ended", key: "ended" },
];

const STATUS: Record<SalaryStatus, { label: string; className: string }> = {
    ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
    SCHEDULED: { label: "Starts later", className: "bg-sky-50 text-sky-800 ring-sky-200" },
    ENDED: { label: "Ended", className: "bg-slate-100 text-slate-600 ring-slate-200" },
    NOT_CONFIGURED: { label: "No salary", className: "bg-amber-50 text-amber-800 ring-amber-200" },
};

const SalaryCell = ({ employee }: { employee: EmployeeWithSalary }) => {
    const shown = employee.salary ?? employee.upcomingSalary;
    if (!shown) return <span className="text-sm text-slate-400">—</span>;
    return (
        <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 tabular-nums">
                {money.format(shown.monthlyGross)} <span className="text-xs font-normal text-slate-500">/ month</span>
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
                {money.format(shown.annualBaseSalary)} a year · net {money.format(shown.netPay)}
            </p>
        </div>
    );
};

const ChangeNote = ({ employee }: { employee: EmployeeWithSalary }) => {
    const next = employee.upcomingSalary;
    if (!next) return null;
    return (
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-sky-700">
            <CalendarClock className="size-3" />
            {employee.salary ? (
                <>
                    {money.format(employee.salary.annualBaseSalary)} <ArrowRight className="size-3" /> {money.format(next.annualBaseSalary)} from {date.format(new Date(next.effectiveDate))}
                </>
            ) : (
                <>Starts {date.format(new Date(next.effectiveDate))}</>
            )}
        </p>
    );
};

const EmployeeSalaryStructure = () => {
    const user = useAuthStore((state) => state.user);
    const [search, setSearch] = useState("");
    const [department, setDepartment] = useState("all");
    const [status, setStatus] = useState<SalaryStatus | "all">("all");
    const [page, setPage] = useState(1);
    const debounced = useDebouncedValue(search.trim(), 300);

    const [viewing, setViewing] = useState<EmployeeWithSalary | null>(null);
    const [adding, setAdding] = useState<{ open: boolean; employee?: EmployeeWithSalary }>({ open: false });
    const [reviewing, setReviewing] = useState<EmployeeWithSalary | null>(null);

    const { data: departments = [] } = useDepartments();
    const { data, isLoading, isError, refetch, isFetching } = useGetEmployeesWithSalary({
        page,
        search: debounced || undefined,
        department,
        salaryStatus: status,
    });

    const employees = data?.data ?? [];
    const pagination = data?.pagination;
    const summary = data?.summary;
    // HR can't set their own pay; an admin must.
    const isSelfBlocked = (e: EmployeeWithSalary) => user?.role === "hr" && e.employeeId === user.id;

    if (viewing) {
        const blocked = isSelfBlocked(viewing);
        return (
            <>
                <SalaryStructureView
                    employee={viewing}
                    onBack={() => setViewing(null)}
                    onReview={viewing.salaryStatus === "ACTIVE" && !blocked ? () => setReviewing(viewing) : undefined}
                    onAdd={!blocked ? () => setAdding({ open: true, employee: viewing }) : undefined}
                />
                <AddEmployeeSalaryModal
                    open={adding.open}
                    onOpenChange={(open) => setAdding(open ? adding : { open: false })}
                    employee={adding.employee}
                />
                {reviewing && (
                    <ReviewEmployeeSalaryModal open onOpenChange={(open) => !open && setReviewing(null)} employee={reviewing} />
                )}
            </>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Filter by salary">
                    {FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            role="tab"
                            aria-selected={status === f.id}
                            onClick={() => {
                                setStatus(f.id);
                                setPage(1);
                            }}
                            className={cn(
                                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition",
                                status === f.id ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                            )}
                        >
                            {f.label}
                            {summary && (
                                <span className={cn("rounded-full px-1.5 text-[10px] tabular-nums", f.id === "NOT_CONFIGURED" && summary.notConfigured > 0 ? "bg-amber-100 text-amber-800" : "bg-slate-200/70 text-slate-600")}>
                                    {summary[f.key]}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
                    <div className="relative min-w-48 flex-1 xl:flex-none">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search people"
                            aria-label="Search people"
                            className="h-9 w-full pl-9 xl:w-56"
                        />
                    </div>
                    <select
                        aria-label="Department"
                        value={department}
                        onChange={(event) => {
                            setDepartment(event.target.value);
                            setPage(1);
                        }}
                        className="h-9 w-44 shrink-0 truncate rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
                    >
                        <option value="all">All departments</option>
                        {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.name}
                            </option>
                        ))}
                    </select>
                    <Button className="shrink-0" onClick={() => setAdding({ open: true })}>
                        <Plus className="size-4" /> Add salary
                    </Button>
                </div>
            </div>

            {isError ? (
                <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
                    Couldn't load salaries.
                    <button type="button" onClick={() => void refetch()} className="font-medium underline">
                        Try again
                    </button>
                </div>
            ) : (
                <section className={cn("overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs", isFetching && !isLoading && "opacity-80")}>
                    <div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_auto] gap-4 bg-slate-50/70 px-5 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 md:grid">
                        <span>Person</span>
                        <span>Pay</span>
                        <span>Status</span>
                        <span className="w-24" />
                    </div>
                    {isLoading ? (
                        <div className="space-y-3 p-5">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-12" />
                            ))}
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-400 ring-1 ring-slate-200">
                                <Users className="size-5" />
                            </span>
                            <p className="text-sm font-medium text-slate-800">No one here</p>
                            <p className="mt-1 text-xs text-slate-500">No employees match this search or filter.</p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {employees.map((e) => {
                                const blocked = isSelfBlocked(e);
                                return (
                                    <li key={e.employeeId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_auto]">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <PersonAvatar firstName={e.firstName} lastName={e.lastName} avatarUrl={e.avatarUrl} size="md" />
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-900">{e.employeeName}</p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {[e.jobTitle, e.departments.map((d) => d.name).join(", ")].filter(Boolean).join(" · ") || e.employeeCode || "—"}
                                                </p>
                                                <div className="md:hidden">
                                                    <SalaryCell employee={e} />
                                                </div>
                                                <ChangeNote employee={e} />
                                            </div>
                                        </div>
                                        <div className="hidden md:block">
                                            <SalaryCell employee={e} />
                                        </div>
                                        <div className="hidden md:block">
                                            <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", STATUS[e.salaryStatus].className)}>
                                                {STATUS[e.salaryStatus].label}
                                            </span>
                                        </div>
                                        <div className="flex w-24 justify-end gap-1">
                                            {e.salaryStatus === "NOT_CONFIGURED" || e.salaryStatus === "ENDED" ? (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={blocked}
                                                    title={blocked ? "Ask an admin to set your salary" : undefined}
                                                    onClick={() => setAdding({ open: true, employee: e })}
                                                >
                                                    <Plus className="size-3.5" /> Add
                                                </Button>
                                            ) : (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button size="sm" variant="ghost" aria-label={`Actions for ${e.employeeName}`}>
                                                            <MoreHorizontal className="size-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-44">
                                                        <DropdownMenuItem onClick={() => setViewing(e)}>
                                                            <Eye className="size-4" /> View salary
                                                        </DropdownMenuItem>
                                                        {e.salaryStatus === "ACTIVE" && (
                                                            <DropdownMenuItem disabled={blocked} onClick={() => setReviewing(e)}>
                                                                <Pencil className="size-4" /> Review salary
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {pagination && pagination.totalPages > 1 && (
                        <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                            <span>
                                {pagination.total} people · page {page} of {pagination.totalPages}
                            </span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="sm" disabled={!pagination.hasPreviousPage} onClick={() => setPage((n) => n - 1)} aria-label="Previous page">
                                    <ChevronLeft className="size-4" />
                                </Button>
                                <Button variant="outline" size="sm" disabled={!pagination.hasNextPage} onClick={() => setPage((n) => n + 1)} aria-label="Next page">
                                    <ChevronRight className="size-4" />
                                </Button>
                            </div>
                        </footer>
                    )}
                </section>
            )}

            <AddEmployeeSalaryModal
                open={adding.open}
                onOpenChange={(open) => setAdding(open ? adding : { open: false })}
                employee={adding.employee}
            />
            {reviewing && (
                <ReviewEmployeeSalaryModal
                    open={Boolean(reviewing)}
                    onOpenChange={(open) => !open && setReviewing(null)}
                    employee={reviewing}
                />
            )}
        </div>
    );
};

export default EmployeeSalaryStructure;
