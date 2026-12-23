export type SalaryComponent = {
  id: string;
  salaryId: string;
  name: string;
  percentage: number;
  annualAmount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdditionalEarningFrequency =
  | "MONTHLY"
  | "ANNUAL"
  | "ONE_TIME";

export type AdditionalEarning = {
  id: string;
  salaryId: string;
  name: string;
  amount: number;
  calculationType: "FIXED" | "PERCENTAGE";
  percentage: number | null;
  calculationBase: number | null;
  frequency: AdditionalEarningFrequency;
  createdAt: string;
  updatedAt: string;
};


export type AdditionalEarningInput = {
  name: string;
  calculationType: "FIXED" | "PERCENTAGE";
  amount?: number;
  percentage?: number;
  calculationBase?: number;
  calculationBaseType?:
    | "BASIC_SALARY"
    | "GROSS_SALARY"
    | "HOUSING_ALLOWANCE"
    | "TRANSPORT_ALLOWANCE"
    | "MEDICAL_ALLOWANCE"
    | "MEAL_ALLOWANCE"
    | "WARDROBE_ALLOWANCE"
    | "CUSTOM_AMOUNT";
  frequency: AdditionalEarningFrequency;
};

export type EmployeeSalary = {
  id: string;
  employeeId: string;
  annualBaseSalary: number;
  effectiveDate: string;
  endDate: string | null;
  monthlyGross: number;
  paye: number;
  netPay: number;
  createdAt: string;
  updatedAt: string;
  components: SalaryComponent[];
  additionalEarnings: AdditionalEarning[];
};

export type EmployeeSalaryResponse = {
  success: boolean;
  message: string;
  data: EmployeeSalary;
};

export type CreateSalaryComponentDTO = Omit<
   SalaryComponent,
  "id" | "salaryId" | "createdAt" | "updatedAt"
>;

export type CreateAdditionalEarningDTO = Omit<
  AdditionalEarning,
  "id" | "salaryId" | "createdAt" | "updatedAt"
>;

export type CreateEmployeeSalaryDTO = {
  annualBaseSalary: number;
  effectiveDate: string;
  paye: number;
};

/** ACTIVE: a salary covers today. SCHEDULED: one starts later. ENDED: only past ones. */
export type SalaryStatus = "ACTIVE" | "SCHEDULED" | "ENDED" | "NOT_CONFIGURED";

export interface EmployeeSalarySummary {
  id: string;
  annualBaseSalary: number;
  monthlyGross: number;
  paye: number;
  netPay: number;
  effectiveDate: string;
  endDate?: string | null;
}

export interface SalaryDepartment {
  id: string;
  name: string;
}

export interface EmployeeWithSalary {
  employeeId: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  employeeName: string;
  employeeCode: string | null;
  avatarUrl: string | null;
  jobTitle: string | null;
  employmentStatus: string;
  departments: SalaryDepartment[];
  /** The salary that covers today. */
  salary: EmployeeSalarySummary | null;
  /** The next salary change, if one is scheduled. */
  upcomingSalary?: EmployeeSalarySummary | null;
  salaryStatus: SalaryStatus;
}

export interface SalaryPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface GetEmployeesSalaryResponse {
  success: boolean;
  data: EmployeeWithSalary[];
  summary?: { all: number; active: number; scheduled: number; ended: number; notConfigured: number };
  pagination: SalaryPagination;
}

export interface GetEmployeesSalaryParams {
  page?: number;
  search?: string;
  department?: string;
  salaryStatus?: SalaryStatus | "all";
}

export interface ReviewEmployeeSalaryDTO {
  annualBaseSalary?: number;
  effectiveDate: string;
  paye?: number;
  additionalEarnings?: AdditionalEarningInput[];
}
export interface EmployeeSalaryHistory {
  id: string;
  employeeId: string;
  annualBaseSalary: number;
  effectiveDate: string;
  endDate: string | null;
  monthlyGross: number;
  paye: number;
  netPay: number;
  createdAt: string;
  updatedAt: string;
  components: SalaryComponent[];
  additionalEarnings: AdditionalEarning[];
}

export type DeleteSalaryHistoryParams = {
  employeeId: string;
  salaryId: string;
};

export type DeleteSalaryHistoryResponse = {
  success: boolean;
  message: string;
};