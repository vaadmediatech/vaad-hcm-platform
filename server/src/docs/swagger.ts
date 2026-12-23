/**
 * The OpenAPI document served at /api-docs (UI) and /api-docs.json (raw).
 *
 * Written by hand in `openapi/`: shared schemas in `schemas.ts`, one file per area
 * under `paths/`. When you add or change a route, update its file there too.
 */
import { schemas } from "./openapi/schemas.ts";
import authPaths from "./openapi/paths/auth.ts";
import peoplePaths from "./openapi/paths/people.ts";
import leavePaths from "./openapi/paths/leave.ts";
import documentPaths from "./openapi/paths/documents.ts";
import payPaths from "./openapi/paths/pay.ts";
import onboardingPaths from "./openapi/paths/onboarding.ts";
import accountPaths from "./openapi/paths/account.ts";

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "VAAD HR API",
    version: "1.1.0",
    description: [
      "REST API for VAAD HR: employees, departments, leave, documents, salary, payroll, onboarding and notifications.",
      "",
      "**Signing in:** call `POST /api/auth/login`, copy `data.token`, then click **Authorize** and paste it. " +
        "Sessions are checked on every request, so a signed-out or disabled account gets 401 at once.",
      "",
      "**Roles:** `admin`, `hr`, `manager`, `employee`. Each endpoint lists who may call it. " +
        "Managers only see their direct reports (employees whose `manager_id` is theirs). " +
        "The full rules are in `docs/architecture/PERMISSIONS.md`.",
      "",
      "**Responses** are `{ success, message, data }` unless shown otherwise. " +
        "Errors are `{ success: false, status, code, message, detail }`. " +
        "Dates without a time are `YYYY-MM-DD`; leave days and money from the database are decimal strings.",
    ].join("\n"),
  },
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Auth", description: "Sign in, passwords and devices" },
    { name: "Employees" },
    { name: "Departments" },
    { name: "Leave", description: "Leave types, balances and requests" },
    { name: "Documents", description: "Document types and employee documents" },
    { name: "Salary" },
    { name: "Payroll", description: "Monthly payroll: prepare → calculate → review → approve → process" },
    { name: "Payslips" },
    { name: "Onboarding" },
    { name: "Settings", description: "Your profile and preferences, and organization settings" },
    { name: "Notifications", description: "Your own notifications only" },
    { name: "Dashboard" },
    { name: "Locations", description: "Countries, states and cities for address fields" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas,
  },
  security: [{ bearerAuth: [] }],
  paths: {
    ...authPaths,
    ...peoplePaths,
    ...leavePaths,
    ...documentPaths,
    ...payPaths,
    ...onboardingPaths,
    ...accountPaths,
  },
};
