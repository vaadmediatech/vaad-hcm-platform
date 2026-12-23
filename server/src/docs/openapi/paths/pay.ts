/** Salary, payroll and payslips. */
import {
  arr, date, defineModule, enumOf, int, looseObj, num, obj, pageQuery, ref, searchQuery, str, uuid, type Paths,
} from "../builder.ts";
import { PAYROLL_STATUSES } from "../schemas.ts";

/* -------------------------------- Salary -------------------------------- */

const salary = defineModule("Salary");

const salaryRecord = looseObj("Salary record with calculated monthly and annual figures and its earnings.");

salary.route("get", "/api/salaries/employees", {
  summary: "List employees with their current salary",
  access: ["admin", "hr"],
  query: {
    ...searchQuery,
    department: { schema: str({ default: "all" }), description: "Department ID, or `all`." },
    salaryStatus: {
      schema: enumOf(["all", "ACTIVE", "SCHEDULED", "ENDED", "NOT_CONFIGURED"], { default: "all" }),
      description: "ACTIVE: a salary covers today. SCHEDULED: the first one starts later. ENDED: only past ones. NOT_CONFIGURED: none.",
    },
    ...pageQuery(10),
  },
  description: "People who have left are not listed. Each row has `salary` (today) and `upcomingSalary` (the next change); `summary` counts each status.",
  data: looseObj("Employees with salary summaries, `summary` and pagination."),
});

salary.route("get", "/api/salaries/me", {
  summary: "Your current salary",
  access: "any",
  data: salaryRecord,
});

salary.route("get", "/api/salaries/employees/{employeeId}", {
  summary: "An employee's current salary",
  access: ["admin", "hr"],
  data: salaryRecord,
});

salary.route("post", "/api/salaries/employees/{employeeId}", {
  summary: "Set an employee's salary",
  access: ["admin", "hr"],
  description: "HR cannot set their own salary.",
  body: obj(
    {
      annualBaseSalary: num({ minimum: 0, exclusiveMinimum: true, example: 6000000 }),
      effectiveDate: date(),
      paye: num({ minimum: 0, default: 0 }),
      additionalEarnings: arr(ref("AdditionalEarning"), { default: [] }),
    },
    ["annualBaseSalary", "effectiveDate"]
  ),
  status: 201,
  data: salaryRecord,
  errors: { 403: "HR can't set their own salary" },
});

salary.route("post", "/api/salaries/employees/{employeeId}/review", {
  summary: "Review (change) an employee's salary",
  access: ["admin", "hr"],
  description: "Creates a new salary from `effectiveDate`. Send at least one of the salary, PAYE or earnings. HR cannot review their own salary.",
  errors: { 403: "HR can't change their own salary" },
  body: obj(
    {
      annualBaseSalary: num({ minimum: 0, exclusiveMinimum: true }),
      effectiveDate: date(),
      paye: num({ minimum: 0 }),
      additionalEarnings: arr(ref("AdditionalEarning")),
    },
    ["effectiveDate"]
  ),
  status: 201,
  data: salaryRecord,
});

salary.route("get", "/api/salaries/employees/{employeeId}/history", {
  summary: "An employee's salary history",
  access: "any",
  description: "Admin/HR: anyone. Everyone else: only themselves.",
  data: arr(salaryRecord),
});

salary.route("delete", "/api/salaries/employees/{employeeId}/salary-history/{salaryId}", {
  summary: "Delete a salary history entry",
  access: ["admin", "hr"],
  description: "HR cannot delete entries from their own history.",
  errors: { 403: "HR can't change their own salary" },
});

/* -------------------------------- Payroll ------------------------------- */

const payroll = defineModule("Payroll");

const payrollData = obj({ payroll: ref("MonthlyPayroll") });
const wrongStatus = { 409: "The payroll isn't at the right step for this" };

payroll.route("get", "/api/payrolls/overview", {
  summary: "Payroll overview",
  access: ["admin", "hr"],
  description:
    "The latest paid run and the one before it, the run in progress, the next month to run, who can be paid that month (and who is missing a salary or bank details), year-to-date totals and the last six paid months.",
  data: looseObj("Overview figures."),
});

payroll.route("get", "/api/payrolls", {
  summary: "List payroll runs",
  access: ["admin", "hr"],
  query: {
    ...pageQuery(10),
    year: { schema: int({ minimum: 2000, maximum: 2100 }) },
    month: { schema: int({ minimum: 1, maximum: 12 }) },
    status: { schema: enumOf(PAYROLL_STATUSES) },
    ...searchQuery,
  },
  data: looseObj("Runs (each with `skippedCount`), the years that have runs, and pagination."),
});

payroll.route("post", "/api/payrolls/prepare", {
  summary: "Create a payroll run for a month",
  access: ["admin", "hr"],
  description:
    "Up to next month (Lagos time). With `calculate: true` it is calculated at once; if that fails the run is kept as a draft and `calculationError` says why.",
  body: obj(
    { month: int({ minimum: 1, maximum: 12 }), year: int({ minimum: 2000, maximum: 2100 }), calculate: { type: "boolean" } },
    ["month", "year"]
  ),
  status: 201,
  data: ref("MonthlyPayroll"),
  errors: { 400: "More than a month ahead", 409: "A payroll for this month exists" },
});

payroll.route("get", "/api/payrolls/{payrollId}", {
  summary: "Get a payroll run with its employees",
  access: ["admin", "hr"],
  description:
    "Includes who did each step, payslip counts, how many people have no bank details, the departments and a page of employees with their pay lines.",
  query: {
    ...searchQuery,
    department: { schema: str(), description: "Department name." },
    ...pageQuery(10),
  },
  data: payrollData,
});

payroll.route("post", "/api/payrolls/{payrollId}/calculate", {
  summary: "Calculate (or recalculate) everyone's pay",
  access: ["admin", "hr"],
  description:
    "Draft or calculated runs only; clears any sign-off. Pay is split by day across joins, exits and salary changes. Monthly earnings are prorated; one-time earnings are paid in the month their salary takes effect; December adds the 13th Month (15% of annual basic). People with no salary covering the month are listed in `skippedEmployees`.",
  data: looseObj("The run and the skipped employees."),
  errors: { 400: "Nobody can be paid, or a salary has no Basic Salary component", 409: "Reviewed or approved: reopen it first" },
});

payroll.route("patch", "/api/payrolls/{payrollId}/review", {
  summary: "Mark a calculated payroll as reviewed",
  access: ["admin", "hr"],
  description: "Other admin/HR are notified to approve it.",
  data: payrollData,
  errors: wrongStatus,
});

payroll.route("patch", "/api/payrolls/{payrollId}/approve", {
  summary: "Approve a reviewed payroll",
  access: ["admin", "hr"],
  description: "HR can't approve a run they reviewed; admins can. Other admin/HR are notified.",
  data: payrollData,
  errors: { 403: "You reviewed it, so someone else must approve it", ...wrongStatus },
});

payroll.route("patch", "/api/payrolls/{payrollId}/reopen", {
  summary: "Reopen a reviewed or approved payroll",
  access: ["admin", "hr"],
  description: "Back to CALCULATED so it can be corrected; review and approval start again. A paid run can't be reopened.",
  data: payrollData,
  errors: wrongStatus,
});

payroll.route("post", "/api/payrolls/{payrollId}/process", {
  summary: "Mark an approved payroll as paid",
  access: ["admin", "hr"],
  description: "Settles its 13th Month records, then creates payslips in the background and tells each employee theirs is ready.",
  data: payrollData,
  errors: wrongStatus,
});

payroll.route("get", "/api/payrolls/{payrollId}/bank-schedule", {
  summary: "Download the bank schedule (CSV)",
  access: ["admin", "hr"],
  description:
    "Approved or paid runs. One row per person (bank, account number, account name, net pay) and a total. The `X-Missing-Bank-Details` header counts people without bank details.",
  successDescription: "CSV file (text/csv)",
  rawResponse: { type: "string", format: "binary" },
  errors: { 409: "Not approved yet" },
});

payroll.route("delete", "/api/payrolls/{payrollId}", {
  summary: "Delete a payroll run",
  access: ["admin", "hr"],
  description: "Draft or calculated runs only.",
  status: 204,
  successDescription: "Deleted (no body)",
  rawResponse: {},
  errors: { 409: "Reviewed, approved or paid" },
});

payroll.route("get", "/api/payrolls/{payrollId}/payslips", {
  summary: "List everyone in a run with their payslip",
  access: ["admin", "hr"],
  query: { ...searchQuery, ...pageQuery(25) },
  data: looseObj("`summary` (total, ready, failed, missing) and rows with status READY, FAILED or NOT_CREATED, plus pagination."),
});

payroll.route("post", "/api/payrolls/{payrollId}/payslips/generate", {
  summary: "Create missing or failed payslips",
  access: ["admin", "hr"],
  description: "Paid runs only. Ready payslips are kept; people whose payslip is newly created are notified.",
  data: obj({ payrollId: uuid(), totalEmployees: int(), readyCount: int(), failedCount: int(), newlyReadyEmployeeIds: arr(uuid()) }),
  errors: { 409: "The payroll isn't paid yet" },
});

/* ------------------------------- Payslips ------------------------------- */

const payslips = defineModule("Payslips");

payslips.route("get", "/api/payslips/me", {
  summary: "Your payslips",
  access: "any",
  description: "One row per paid month, newest first. `payslipId` is null while the PDF is being created.",
  data: arr(
    obj({
      id: uuid(),
      month: int(),
      year: int(),
      paidAt: str({ format: "date-time", nullable: true }),
      grossPay: str(),
      additionalEarnings: str(),
      paye: str(),
      otherDeductions: str(),
      netPay: str(),
      payslipId: str({ format: "uuid", nullable: true }),
      generatedAt: str({ format: "date-time", nullable: true }),
    })
  ),
});

payslips.route("get", "/api/payslips/{payslipId}/download", {
  summary: "Get a download link for a payslip PDF",
  access: "any",
  description: "Admin/HR: any payslip. Everyone else: their own (someone else's returns 404). The signed URL lasts 5 minutes.",
  pathNotes: { payslipId: "Payslip ID." },
  data: obj({ payslipId: uuid(), downloadUrl: str({ format: "uri" }), expiresIn: int({ example: 300, description: "Seconds." }) }),
  errors: { 409: "The PDF isn't ready yet" },
});

const paths: Paths = { ...salary.paths, ...payroll.paths, ...payslips.paths };
export default paths;
