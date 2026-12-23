import type { CalculationBaseType, EarningFrequency, MonthlyPayrollStatus, Prisma } from "@prisma/client";

export interface PreparePayrollInput {
    month: number;
    year: number;
}

/** Who is acting on a payroll run. */
export interface PayrollActor {
    id: string;
    role: string;
}

/** Someone left out of a run, and why. A `type` (not interface) so it can be stored as JSON. */
export type SkippedEmployee = {
    employeeId: string;
    employeeName: string;
    /** SALARY_NOT_CONFIGURED: no salary at all. NO_SALARY_FOR_PAYROLL_PERIOD: none covers this month. */
    reason: "SALARY_NOT_CONFIGURED" | "NO_SALARY_FOR_PAYROLL_PERIOD";
};

export interface EmployeePayrollSnapshot {
    employeeId: string;
    employeeName: string;
    employeeNumber: string | null;
    employeeEmail: string;
    jobTitle: string | null;
    departmentNames: string[];
    annualBaseSalary: Prisma.Decimal;
    monthlyGross: Prisma.Decimal;
    additionalEarnings: Prisma.Decimal;
    grossPay: Prisma.Decimal;
    paye: Prisma.Decimal;
    otherDeductions: Prisma.Decimal;
    netPay: Prisma.Decimal;
    components: {
        name: string;
        percentage: Prisma.Decimal;
        annualAmount: Prisma.Decimal;
        monthlyAmount: Prisma.Decimal;
    }[];
    earnings: {
        name: string;
        amount: Prisma.Decimal;
        calculationType: "FIXED" | "PERCENTAGE";
        percentage: Prisma.Decimal | null;
        calculationBase: Prisma.Decimal | null;
        calculationBaseType: CalculationBaseType | null;
        frequency: EarningFrequency;
    }[];
}

export interface SalaryPeriod {
    salary: {
        id: string;
        effectiveDate: Date;
        endDate: Date | null;
        monthlyGross: Prisma.Decimal;
        paye: Prisma.Decimal;
        annualBaseSalary: Prisma.Decimal;
        components: { name: string; percentage: Prisma.Decimal; annualAmount: Prisma.Decimal }[];
        additionalEarnings: {
            name: string;
            amount: Prisma.Decimal;
            calculationType: "FIXED" | "PERCENTAGE";
            percentage: Prisma.Decimal | null;
            calculationBase: Prisma.Decimal | null;
            calculationBaseType: CalculationBaseType | null;
            frequency: EarningFrequency;
        }[];
    };
    startDate: Date;
    endDate: Date;
    days: number;
}

export interface GetPayrollByIdParams {
    search?: string;
    department?: string;
    page?: number;
    limit?: number;
}

export interface GetPayrollsInput {
    page: number;
    limit: number;
    year?: number;
    month?: number;
    search?: string;
    status?: MonthlyPayrollStatus;
}
