import { arr, binary, bool, date, defineModule, enumOf, int, obj, pageQuery, ref, searchQuery, str, uuid } from "../builder.ts";
import { DOCUMENT_CATEGORIES, DOCUMENT_STATUSES } from "../schemas.ts";

const { paths, route } = defineModule("Documents");

const EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "doc", "docx"] as const;

const documentTypeBody = {
  name: str({ minLength: 2, maxLength: 150 }),
  category: enumOf(DOCUMENT_CATEGORIES),
  description: str({ maxLength: 500 }),
  isRequired: bool({ default: false }),
  hasExpiry: bool({ default: false, description: "Uploads must then carry a future expiry date." }),
  allowedExtensions: arr(enumOf(EXTENSIONS), { minItems: 1, default: ["pdf", "jpg", "jpeg", "png"] }),
  maxSizeMb: int({ minimum: 1, maximum: 90, default: 5 }),
  isActive: bool({ default: true }),
};

const uploadForm = obj(
  {
    file: binary("Must match the type's allowed extensions and size limit (90 MB hard cap)."),
    documentTypeId: uuid({ description: "An active document type." }),
    expiry_date: date({ description: "Required, and not in the past, when the type has an expiry. Ignored otherwise." }),
    notes: str({ maxLength: 500 }),
  },
  ["file", "documentTypeId"]
);

const ownFilters = {
  ...searchQuery,
  status: { schema: enumOf(DOCUMENT_STATUSES) },
  document_type_id: { schema: uuid() },
};

const uploadErrors = {
  400: "No file, wrong file type, file too large, type turned off, or expiry date missing or in the past",
  404: "Document type or employee not found",
};

const statusCounts = obj({ all: int(), pending: int(), approved: int(), rejected: int() });

/* ---------------------------- Document types ---------------------------- */

route("get", "/api/documents/types", {
  summary: "List document types",
  access: "any",
  description: "Admin/HR see every type with `documentCount`; everyone else sees active types only. Required types come first.",
  query: {
    ...searchQuery,
    requirement: { schema: enumOf(["required", "optional"]) },
    status: { schema: enumOf(["active", "inactive"]), description: "Admin/HR only." },
  },
  data: arr(ref("DocumentType")),
});

route("post", "/api/documents", {
  summary: "Create a document type",
  access: ["admin", "hr"],
  body: obj(documentTypeBody, ["name", "category"]),
  status: 201,
  data: ref("DocumentType"),
  errors: { 409: "A type with this name exists (case ignored)" },
});

route("patch", "/api/documents/types/{id}", {
  summary: "Update a document type",
  access: ["admin", "hr"],
  description: "Send at least one field.",
  body: obj({ ...documentTypeBody, description: str({ maxLength: 500, nullable: true }) }),
  data: ref("DocumentType"),
  errors: { 409: "A type with this name exists" },
});

route("patch", "/api/documents/types/{id}/status", {
  summary: "Turn a document type on or off",
  access: ["admin", "hr"],
  description: "A turned-off type accepts no new uploads and leaves the checklist; existing documents stay.",
  body: obj({ isActive: bool() }, ["isActive"]),
  data: ref("DocumentType"),
});

route("delete", "/api/documents/types/{id}", {
  summary: "Delete a document type",
  access: ["admin", "hr"],
  data: obj({ id: uuid(), name: str() }),
  errors: { 409: "Documents exist for this type: turn it off instead" },
});

/* ---------------------------- Your documents ---------------------------- */

route("get", "/api/documents/my", {
  summary: "Your documents",
  access: "any",
  query: ownFilters,
  data: arr(ref("EmployeeDocument")),
});

route("get", "/api/documents/my/stats", {
  summary: "Counts for your documents",
  access: "any",
  data: obj({
    total: int(),
    pending: int(),
    approved: int(),
    rejected: int(),
    required: int(),
    complete: int(),
    needsAttention: int({ description: "Required documents missing, rejected or expired." }),
  }),
});

route("get", "/api/documents/my/checklist", {
  summary: "Your required-documents checklist",
  access: "any",
  data: ref("DocumentChecklist"),
});

route("post", "/api/documents/me", {
  summary: "Upload one of your documents",
  access: "any",
  description: "Starts as `pending`; admin/HR are notified to review it.",
  form: uploadForm,
  status: 201,
  data: ref("EmployeeDocument"),
  errors: uploadErrors,
});

/* ------------------------- Employees' documents ------------------------- */

route("get", "/api/documents", {
  summary: "List all employees' documents",
  access: ["admin", "hr"],
  description: "Search matches the employee's name or email, the file name and the type name. `counts` ignores the status filter.",
  query: {
    ...ownFilters,
    employee_id: { schema: uuid() },
    expiry: { schema: enumOf(["expiring", "expired"]), description: "Current documents only." },
    ...pageQuery(10),
  },
  rawResponse: obj({
    success: bool({ example: true }),
    message: str(),
    data: arr(ref("EmployeeDocument")),
    counts: statusCounts,
    pagination: ref("Pagination"),
  }),
});

route("get", "/api/documents/stats", {
  summary: "Company-wide document counts and compliance",
  access: ["admin", "hr"],
  data: obj({
    total: int(),
    pending: int(),
    approved: int(),
    rejected: int(),
    verified: int({ description: "Same as approved (kept for older clients)." }),
    expiring: int(),
    expired: int(),
    compliance: obj({
      activeEmployees: int(),
      requiredTypes: int(),
      employeesComplete: int({ description: "People with every required document approved and valid." }),
      missingItems: int(),
      byType: arr(obj({ id: uuid(), name: str(), complete: int(), pending: int(), missing: int() })),
    }),
  }),
});

route("get", "/api/documents/recent", {
  summary: "The 6 latest uploads",
  access: ["admin", "hr"],
  data: arr(ref("EmployeeDocument")),
});

route("get", "/api/documents/expiring", {
  summary: "Current documents expiring within 30 days",
  access: ["admin", "hr"],
  description: "Active employees only; replaced and rejected uploads are left out.",
  data: arr({ allOf: [ref("EmployeeDocument"), obj({ days_left: int() })] }),
});

route("get", "/api/documents/expired", {
  summary: "Current documents that have expired",
  access: ["admin", "hr"],
  description: "Active employees only; replaced and rejected uploads are left out.",
  data: arr({ allOf: [ref("EmployeeDocument"), obj({ days_left: int({ description: "Negative." }) })] }),
});

route("post", "/api/documents/employee/{employeeId}", {
  summary: "Upload a document for an employee",
  access: "any",
  description: "Admin/HR: anyone; approved at once when it's for someone else, and the owner is notified. Others: only themselves (starts as `pending`).",
  pathNotes: { employeeId: "Employee ID." },
  form: uploadForm,
  status: 201,
  data: ref("EmployeeDocument"),
  errors: uploadErrors,
});

route("get", "/api/documents/employee/{employeeId}", {
  summary: "List an employee's documents",
  access: "any",
  description: "Admin/HR: anyone. Managers: direct reports. Employees: themselves.",
  pathNotes: { employeeId: "Employee ID." },
  query: ownFilters,
  data: arr(ref("EmployeeDocument")),
});

route("get", "/api/documents/employee/{employeeId}/checklist", {
  summary: "An employee's required-documents checklist",
  access: "any",
  description: "Same visibility as listing their documents.",
  pathNotes: { employeeId: "Employee ID." },
  data: ref("DocumentChecklist"),
});

route("get", "/api/documents/{documentId}", {
  summary: "Get a document with a preview link and its history",
  access: "any",
  description: "Admin/HR: any. Managers: their reports' and their own. Employees: their own.",
  pathNotes: { documentId: "Document ID." },
  data: ref("DocumentDetails"),
});

route("get", "/api/documents/download/{documentId}", {
  summary: "Get a download link for a document",
  access: "any",
  description: "A signed URL valid for 15 minutes that downloads the file. Same visibility as getting the document.",
  pathNotes: { documentId: "Document ID." },
  data: obj({ url: str({ format: "uri" }), expires_in: int({ example: 900, description: "Seconds." }) }),
});

route("patch", "/api/documents/verify/{documentId}", {
  summary: "Approve or reject a document",
  access: ["admin", "hr"],
  description: "Only pending documents. HR can't review their own documents (admins can). The owner is notified.",
  body: obj({ status: enumOf(["approved", "rejected"]), notes: str({ maxLength: 500, description: "Required when rejecting." }) }, ["status"]),
  data: ref("EmployeeDocument"),
  errors: { 400: "Rejection reason missing", 409: "Already reviewed" },
});

route("delete", "/api/documents/{documentId}", {
  summary: "Delete or withdraw a document",
  access: "any",
  description: "Admin/HR: any document. The owner: only while it's pending (withdraw). The stored file is removed too.",
  pathNotes: { documentId: "Document ID." },
  data: obj({ id: uuid() }),
  errors: { 400: "Already reviewed: only admin/HR can delete it now", 409: "Reviewed while you were withdrawing it" },
});

export default paths;
