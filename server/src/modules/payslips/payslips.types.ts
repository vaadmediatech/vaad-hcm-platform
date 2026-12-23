export type GeneratePayrollPayslipsResult = {
    payrollId: string;
    totalEmployees: number;
    readyCount: number;
    failedCount: number;
    /** Employees whose payslip was created by this run (to notify). */
    newlyReadyEmployeeIds: string[];
};

export type PayslipLine = {
    label: string;
    amount: string;
};

export type PayslipPdfInput = {
    month: number;
    year: number;
    /** When the run was marked as paid. */
    paidOn?: Date | null;
    employeeName: string;
    employeeNumber: string | null;
    jobTitle?: string | null;
    departmentNames: string[];
    bankName?: string | null;
    /** Already masked, e.g. "•••• 1234". */
    accountNumber?: string | null;
    payeId?: string | null;
    components: PayslipLine[];
    earnings: PayslipLine[];
    monthlyGross: string;
    grossPay: string;
    paye: string;
    otherDeductions: string;
    netPay: string;
    /** Company logo (PNG or JPEG) from Organization settings; the built-in logo is used without it. */
    companyLogo?: Buffer | null;
};
