import {
  arr, bool, date, defineModule, enumOf, int, nullable, obj, pageQuery, ref, searchQuery, str, uuid,
} from "../builder.ts";
import { EMPLOYMENT_TYPES, LEAVE_STATUSES } from "../schemas.ts";

const { paths, route } = defineModule("Leave");

const leaveTypeBody = {
  name: str({ minLength: 2, example: "Annual leave" }),
  is_paid: bool({ default: true }),
  requires_document: bool({ default: false }),
  carries_over: bool({ default: false }),
  default_days_per_year: nullable(int({ minimum: 0, example: 21 })),
  max_carryover_days: nullable(int({ minimum: 0 })),
  eligible_genders: arr(enumOf(["female", "male"]), { description: "Who gets it. Empty = everyone." }),
  eligible_employment_types: arr(enumOf(EMPLOYMENT_TYPES), { description: "Empty = every type." }),
  min_service_months: int({ minimum: 0, maximum: 120, default: 0, description: "Months since hire date before someone qualifies." }),
};

const leaveSummary = obj({
  id: uuid(),
  start_date: date(),
  end_date: date(),
  total_days: str({ example: "3.0" }),
  status: enumOf(LEAVE_STATUSES),
  is_current: bool({ description: "The leave covers today." }),
  employee: obj({ id: uuid(), first_name: str(), last_name: str(), job_title: { type: "string", nullable: true }, avatar_url: { type: "string", nullable: true } }),
  leaveType: obj({ id: uuid(), name: str() }),
});

const typeBalanceRow = obj({
  leave_type_id: uuid(),
  name: str(),
  entitled: { type: "number" },
  used: { type: "number" },
  pending: { type: "number" },
  remaining: { type: "number" },
});

/* ---------------------------- Leave types ---------------------------- */

route("get", "/api/leaves", {
  summary: "List leave types",
  access: "any",
  description: "`eligible` says whether you qualify today. Admin/HR also get `eligible_count` per type and `summary`.",
  rawResponse: obj({
    success: bool({ example: true }),
    count: int(),
    data: arr(ref("LeaveType")),
    summary: obj(
      { active_employees: int(), missing_gender: int(), missing_hire_date: int() },
      [],
      { description: "Admin/HR only: people missing details that limited leave types depend on." }
    ),
  }),
});

route("post", "/api/leaves", {
  summary: "Create a leave type",
  access: ["admin", "hr"],
  description: "Creates this year's balance for every current employee who meets the eligibility rules.",
  body: obj(leaveTypeBody, ["name"]),
  status: 201,
  data: ref("LeaveType"),
});

route("get", "/api/leaves/{id}", {
  summary: "Get a leave type",
  access: ["admin", "hr"],
  pathNotes: { id: "Leave type ID." },
  data: ref("LeaveType"),
});

route("patch", "/api/leaves/types/{id}", {
  summary: "Update a leave type",
  access: ["admin", "hr"],
  description:
    "Changing `default_days_per_year` moves this year's balances by the difference, so carried-over days " +
    "are kept. Earlier years are not changed. Unpaid leave can't carry over. Changing the eligibility rules " +
    "adds balances for people who now qualify and removes untouched ones (nothing used or booked) for people who don't.",
  body: obj(leaveTypeBody),
  data: ref("LeaveType"),
});

route("delete", "/api/leaves/types/{id}", {
  summary: "Delete a leave type",
  access: ["admin", "hr"],
  data: ref("LeaveType"),
  errors: { 409: "The type is in use" },
});

/* ------------------------------- Stats ------------------------------- */

route("get", "/api/leaves/stats", {
  summary: "Leave statistics",
  access: "any",
  description: "Scoped by role: admin/HR the whole company, managers their direct reports, employees themselves.",
  data: obj({
    totalRequests: int(),
    pendingRequests: int(),
    approvedRequests: int(),
    approvedLeaves: int(),
    rejectedLeaves: int(),
    cancelledRequests: int(),
    currentlyOnLeave: int(),
    upcomingLeaves: int({ description: "Approved leave starting in the next 30 days." }),
    daysTakenThisYear: { type: "number" },
  }),
});

/* ------------------------------ Balances ----------------------------- */

route("get", "/api/leaves/balance", {
  summary: "Your leave balances for this year",
  access: "any",
  data: arr(ref("LeaveBalance")),
});

route("get", "/api/leaves/balance/team", {
  summary: "Your direct reports' balances for this year",
  access: "any",
  description: "Meant for managers. Returns an empty list when you have no direct reports.",
  data: arr(ref("LeaveBalance")),
});

route("get", "/api/leaves/balance/all", {
  summary: "Balances per employee for this year",
  access: ["admin", "hr", "manager"],
  description: "Managers see only their direct reports.",
  query: {
    ...searchQuery,
    departmentId: { schema: uuid() },
    leaveTypeId: { schema: uuid() },
    ...pageQuery(10),
  },
  rawResponse: obj({
    success: bool({ example: true }),
    data: arr(
      obj({
        employee: ref("EmployeeSummary"),
        total_entitled: { type: "number" },
        total_used: { type: "number" },
        total_pending: { type: "number" },
        total_remaining: { type: "number" },
        active_types_used: int(),
        leave_types_used: arr(str()),
        balances: arr(typeBalanceRow),
      })
    ),
    pagination: ref("Pagination"),
  }),
});

route("get", "/api/leaves/balance/{id}", {
  summary: "One employee's balances for this year",
  access: ["admin", "hr", "manager"],
  pathNotes: { id: "Employee ID. Managers: direct reports and themselves only." },
  data: arr(ref("LeaveBalance")),
});

/* ------------------------------ Requests ----------------------------- */

route("get", "/api/leaves/request", {
  summary: "List leave requests",
  access: "any",
  description:
    "Admin/HR see everyone, managers their direct reports and themselves, employees only themselves. " +
    "`counts` gives the total per status for the same filters, ignoring `status`.",
  query: {
    employee_id: { schema: uuid() },
    status: { schema: enumOf(LEAVE_STATUSES) },
    ...searchQuery,
    leave_type_id: { schema: uuid() },
    ...pageQuery(10),
  },
  rawResponse: obj({
    success: bool({ example: true }),
    data: arr(ref("LeaveRequest")),
    counts: obj({ all: int(), pending: int(), approved: int(), rejected: int(), cancelled: int() }),
    pagination: ref("Pagination"),
  }),
});

route("post", "/api/leaves/request", {
  summary: "Request leave",
  access: "any",
  description:
    "Counts working days (Monday–Friday). The request must stay inside one calendar year, include at least one " +
    "working day, not overlap your other pending or approved requests, and fit your balance for that year. " +
    "The days are reserved (pending) until the request is reviewed. Types that require a document must be " +
    "booked by HR. You must meet the type's eligibility rules on the start date (403 `NOT_ELIGIBLE`, with the reason).",
  body: obj(
    {
      leave_type_id: uuid(),
      start_date: date(),
      end_date: date(),
      reason: str({ maxLength: 1000 }),
    },
    ["leave_type_id", "start_date", "end_date"]
  ),
  status: 201,
  data: ref("LeaveRequest"),
  errors: { 403: "Not eligible for this leave type (`NOT_ELIGIBLE`)" },
});

route("get", "/api/leaves/request/{id}", {
  summary: "Get a leave request",
  access: "any",
  pathNotes: { id: "Leave request ID. Same visibility as the list." },
  data: ref("LeaveRequest"),
});

route("patch", "/api/leaves/{id}", {
  summary: "Approve or decline a leave request",
  access: ["admin", "hr", "manager"],
  description:
    "Managers review only their direct reports. Nobody reviews their own request, except admins. " +
    "Approving leave that has already started records the elapsed days at once.",
  pathNotes: { id: "Leave request ID." },
  body: {
    oneOf: [
      obj({ action: enumOf(["APPROVE"]) }, ["action"]),
      obj({ action: enumOf(["REJECT"]), rejectionReason: str({ minLength: 1 }) }, ["action", "rejectionReason"]),
    ],
    discriminator: { propertyName: "action" },
  },
  errors: { 409: "Already reviewed or cancelled (`ALREADY_PROCESSED`)" },
});

route("patch", "/api/leaves/{id}/cancel", {
  summary: "Cancel your own leave request",
  access: "any",
  description:
    "Works for pending requests and approved leave that hasn't started. The reserved days go back to the " +
    "balance and the reviewer is notified. Leave that has started returns 400 `CANNOT_CANCEL_REQUEST`.",
  pathNotes: { id: "Leave request ID." },
  data: ref("LeaveRequest"),
  errors: { 409: "Already reviewed or cancelled" },
});

route("get", "/api/leaves/on-leave", {
  summary: "Who is on leave",
  access: "any",
  description: "Approved leave that covers today, or starts within `days`. Scoped by role like the request list.",
  query: { days: { schema: int({ minimum: 0, maximum: 90, default: 0 }), description: "Also include leave starting within this many days." } },
  data: arr(leaveSummary),
});

route("get", "/api/leaves/recent", {
  summary: "Most recent leave requests",
  access: "any",
  description: "The 6 newest requests you can see.",
  data: arr(ref("LeaveRequest")),
});

export default paths;
