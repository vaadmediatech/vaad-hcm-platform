/** Money comes from the server as decimal strings ("123456.78"). */
export type Money = string;

export type PayrollStatus = "DRAFT" | "CALCULATED" | "REVIEWED" | "APPROVED" | "PROCESSED" | "CANCELLED";

export interface Period {
    month: number;
    year: number;
}

export interface SkippedEmployee {
    employeeId: string;
    employeeName: string;
    reason: "SALARY_NOT_CONFIGURED" | "NO_SALARY_FOR_PAYROLL_PERIOD";
}

export interface PayrollTotals {
    totalEmployees: number;
    totalGross: Money;
    totalEarnings: Money;
    totalPaye: Money;
    totalDeductions: Money;
    totalNetPay: Money;
}

export interface PayrollSummary extends Period, PayrollTotals {
    id: string;
    status: PayrollStatus;
    processedAt: string | null;
}

export interface PayrollListItem extends PayrollSummary {
    preparedAt: string | null;
    reviewedAt: string | null;
    approvedAt: string | null;
    createdAt: string;
    skippedCount: number;
}

export interface PayrollList {
    years: number[];
    payrolls: PayrollListItem[];
    pagination: Pagination;
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PayrollListParams {
    page?: number;
    limit?: number;
    year?: number;
    status?: PayrollStatus;
}

export interface NamedPerson {
    id: string;
    name: string;
}

export interface PayrollOverview {
    latestPayroll: PayrollSummary | null;
    previousPayroll: PayrollSummary | null;
    inProgressPayroll: (PayrollSummary & { reviewedBy: string | null; skippedCount: number }) | null;
    nextPeriod: Period & { canPrepare: boolean };
    readiness: {
        employees: number;
        ready: number;
        missingSalary: NamedPerson[];
        missingBankDetails: NamedPerson[];
    };
    yearToDate: { year: number; runs: number; totalGross: Money; totalPaye: Money; totalNetPay: Money };
    trend: PayrollSummary[];
    recentProcessedPayrolls: PayrollSummary[];
}

export interface PayrollComponentLine {
    id: string;
    name: string;
    percentage: Money;
    annualAmount: Money;
    monthlyAmount: Money;
}

export interface PayrollEarningLine {
    id: string;
    name: string;
    amount: Money;
    calculationType: "FIXED" | "PERCENTAGE";
    percentage: Money | null;
    frequency: "MONTHLY" | "ANNUAL" | "ONE_TIME";
}

export type PayslipState = "PENDING" | "GENERATED" | "FAILED";

export interface PayrollEmployee {
    id: string;
    employeeId: string;
    employeeName: string;
    employeeNumber: string | null;
    employeeEmail: string | null;
    jobTitle: string | null;
    departmentNames: string[];
    annualBaseSalary: Money;
    monthlyGross: Money;
    additionalEarnings: Money;
    grossPay: Money;
    paye: Money;
    otherDeductions: Money;
    netPay: Money;
    components: PayrollComponentLine[];
    earnings: PayrollEarningLine[];
    payslip: { id: string; status: PayslipState; generatedAt: string | null; failureReason: string | null } | null;
    employee: { avatar_url: string | null; employee_code: string | null; status: string; has_bank_details: boolean } | null;
}

export interface PayrollDetails extends PayrollSummary {
    periodStart: string;
    periodEnd: string;
    preparedAt: string | null;
    reviewedAt: string | null;
    approvedAt: string | null;
    preparedByName: string | null;
    reviewedByName: string | null;
    approvedByName: string | null;
    processedByName: string | null;
    reviewedBy: string | null;
    skippedEmployees: SkippedEmployee[];
    missingBankDetails: number;
    payslips: { generated: number; failed: number; pending: number };
    employees: PayrollEmployee[];
    departments: string[];
    pagination: Pagination;
}

export interface PayrollDetailsParams {
    search?: string;
    department?: string;
    page?: number;
    limit?: number;
}

export interface PrepareResult extends PayrollSummary {
    calculationError: string | null;
    skippedEmployees?: SkippedEmployee[];
}

export type PayslipRowStatus = "READY" | "FAILED" | "NOT_CREATED";

export interface PayslipRow {
    id: string;
    employeeId: string;
    employeeName: string;
    employeeNumber: string | null;
    employeeEmail: string | null;
    jobTitle: string | null;
    departmentNames: string[];
    grossPay: Money;
    netPay: Money;
    payslipId: string | null;
    status: PayslipRowStatus;
    fileName: string | null;
    generatedAt: string | null;
    failureReason: string | null;
}

export interface PayslipList {
    payroll: Period & { id: string; status: PayrollStatus; processedAt: string | null; totalEmployees: number };
    summary: { total: number; ready: number; failed: number; missing: number };
    payslips: PayslipRow[];
    pagination: Pagination;
}

export interface GenerateResult {
    payrollId: string;
    totalEmployees: number;
    readyCount: number;
    failedCount: number;
}

export interface MyPayslip extends Period {
    id: string;
    paidAt: string | null;
    grossPay: Money;
    additionalEarnings: Money;
    paye: Money;
    otherDeductions: Money;
    netPay: Money;
    payslipId: string | null;
    generatedAt: string | null;
}

export interface ApiEnvelope<T> {
    success: boolean;
    message: string;
    data: T;
}
