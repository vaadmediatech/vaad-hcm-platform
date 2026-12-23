/** Employees and departments. */
import {
  arr, bool, date, defineModule, enumOf, int, looseObj, nullable, obj, pageQuery, ref, searchQuery, str, uuid, type Paths,
} from "../builder.ts";
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES, GENDERS, ROLES } from "../schemas.ts";

/* ------------------------------- Employees ------------------------------- */

const employees = defineModule("Employees");

employees.route("post", "/api/employees", {
  summary: "Create an employee",
  access: ["admin", "hr"],
  description:
    "New employees always get role `employee` and a random temporary password, returned once as " +
    "`temporaryPassword`. They are put on onboarding automatically. Contract and intern staff need " +
    "`contract_end_date` after `hire_date`.",
  body: obj(
    {
      first_name: str({ minLength: 2 }),
      last_name: str({ minLength: 2 }),
      email: str({ format: "email" }),
      phone: str(),
      job_title: str(),
      gender: enumOf(GENDERS, { description: "Some leave types depend on it." }),
      hire_date: date(),
      employment_type: enumOf(EMPLOYMENT_TYPES, { default: "full-time" }),
      contract_end_date: date({ description: "Required for contract and intern." }),
    },
    ["first_name", "last_name", "email", "hire_date"]
  ),
  status: 201,
  data: looseObj("The new employee.", { temporaryPassword: str() }),
  errors: { 409: "Email already in use" },
});

employees.route("get", "/api/employees", {
  summary: "List employees",
  access: ["admin", "hr", "manager"],
  description: "Managers see only their direct reports.",
  query: {
    ...searchQuery,
    department: { schema: str(), description: "Department ID." },
    status: { schema: enumOf(EMPLOYEE_STATUSES) },
    employment_type: { schema: enumOf(EMPLOYMENT_TYPES) },
    ...pageQuery(10),
  },
  rawResponse: obj({ success: bool({ example: true }), count: int(), data: arr(ref("EmployeeSummary")), pagination: ref("Pagination") }),
});

employees.route("get", "/api/employees/managers", {
  summary: "List people who can be assigned as a manager",
  access: ["admin", "hr"],
  data: arr(ref("EmployeeSummary")),
});

employees.route("get", "/api/employees/contracts-ending", {
  summary: "Contracts and internships ending soon",
  access: ["admin", "hr", "manager"],
  description: "Managers see only their direct reports.",
  query: { days: { schema: int({ minimum: 1, maximum: 365, default: 60 }), description: "Look-ahead window in days." } },
  data: arr(ref("EmployeeSummary")),
});

employees.route("get", "/api/employees/me", {
  summary: "Your own profile",
  access: "any",
  data: ref("Employee"),
});

employees.route("get", "/api/employees/{id}", {
  summary: "Get an employee",
  access: ["admin", "hr", "manager"],
  description: "Managers: direct reports and themselves only.",
  data: ref("Employee"),
});

employees.route("patch", "/api/employees/{id}", {
  summary: "Update an employee",
  access: "any",
  description:
    "Send only the fields to change.\n\n" +
    "- Admin: any field. Only admin can change `role` (others get 403 `ROLE_CHANGE_FORBIDDEN`).\n" +
    "- HR: any field on other people; on their own record only the self-service fields.\n" +
    "- Everyone else: only their own self-service fields (phone, alternate_phone, residential_address, " +
    "city, state_of_residence, emergency_contact_*, next_of_kin_*).\n\n" +
    "`manager_id: null` (or `\"\"`) removes the manager.",
  body: obj({
    first_name: str(), middle_name: str(), last_name: str(),
    gender: nullable(enumOf(GENDERS, { description: "\"\" or null clears it. Changing it updates leave balances." })),
    date_of_birth: nullable(date()), nationality: str(), phone: str(), alternate_phone: str(),
    email: str({ format: "email" }), residential_address: str(), city: str(), state_of_residence: str(),
    emergency_contact_name: str(), emergency_contact_relationship: str(), emergency_contact_number: str(),
    next_of_kin_name: str(), next_of_kin_relationship: str(), next_of_kin_phone: str(),
    next_of_kin_email: str(), next_of_kin_address: str(),
    role: enumOf(ROLES), job_title: str(), job_description: str(),
    department_ids: arr(uuid()), manager_id: nullable(uuid()), work_email: str(),
    status: enumOf(EMPLOYEE_STATUSES), employment_type: enumOf(EMPLOYMENT_TYPES),
    hire_date: nullable(date()), probation_end_date: nullable(date()), contract_end_date: nullable(date()),
    date_exited: nullable(date()), owns_personal_computer: bool(),
    paye_id: str(), bank_name: str(), account_number: str(), account_name: str(),
  }),
  data: ref("Employee"),
});

employees.route("patch", "/api/employees/{id}/deactivate", {
  summary: "Deactivate an employee",
  access: ["admin", "hr"],
  description: "Signs them out everywhere. HR cannot deactivate themselves.",
  data: ref("EmployeeSummary"),
});

employees.route("patch", "/api/employees/{id}/terminate", {
  summary: "Terminate an employee",
  access: ["admin", "hr"],
  description: "Signs them out everywhere. HR cannot terminate themselves.",
  data: ref("EmployeeSummary"),
});

/* ------------------------------ Departments ------------------------------ */

const departments = defineModule("Departments");

const departmentProfile = {
  reports_to: nullable(str()),
  role_purpose: nullable(str()),
  core_responsibilities: arr(str()),
  key_outputs: arr(str()),
  kpis: arr(str()),
  decision_authority: nullable(str()),
  backup_continuity: nullable(str()),
};

departments.route("post", "/api/departments", {
  summary: "Create a department",
  access: ["admin"],
  body: obj(
    {
      name: str({ minLength: 2, maxLength: 255 }),
      description: str({ maxLength: 500 }),
      status: enumOf(["active", "inactive"], { default: "active" }),
    },
    ["name"]
  ),
  status: 201,
  data: ref("Department"),
  errors: { 409: "A department with this name exists" },
});

departments.route("get", "/api/departments", {
  summary: "List departments",
  access: ["admin", "hr"],
  data: arr(ref("Department")),
});

departments.route("get", "/api/departments/{id}", {
  summary: "Get a department",
  access: ["admin", "hr"],
  data: ref("Department"),
});

departments.route("patch", "/api/departments/{id}", {
  summary: "Update a department",
  access: ["admin", "hr"],
  body: obj({
    name: str({ minLength: 2, maxLength: 255 }),
    description: nullable(str({ maxLength: 500 })),
    status: enumOf(["active", "inactive"]),
    manager_id: nullable(uuid()),
    ...departmentProfile,
  }),
  data: ref("Department"),
});

departments.route("get", "/api/departments/{id}/employees", {
  summary: "List a department's members",
  access: ["admin", "hr"],
  data: arr(ref("EmployeeSummary")),
});

departments.route("patch", "/api/departments/{id}/manager", {
  summary: "Assign the department manager",
  access: ["admin", "hr"],
  body: obj({ manager_id: uuid() }, ["manager_id"]),
  data: ref("Department"),
});

departments.route("delete", "/api/departments/{departmentId}/manager", {
  summary: "Remove the department manager",
  access: ["admin", "hr"],
  data: ref("Department"),
});

departments.route("get", "/api/departments/{departmentId}/activities", {
  summary: "Recent activity in a department",
  access: ["admin", "hr"],
  data: arr(looseObj("An activity entry.")),
});

departments.route("get", "/api/departments/{departmentId}/stats", {
  summary: "Department statistics",
  access: ["admin", "hr"],
  data: looseObj("Headcount and related figures."),
});

const paths: Paths = { ...employees.paths, ...departments.paths };
export default paths;
