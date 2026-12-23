import { arr, binary, bool, date, defineModule, enumOf, int, looseObj, obj, ref, str, uuid } from "../builder.ts";
import { MATERIAL_SECTIONS, MATERIAL_TYPES } from "../schemas.ts";

const { paths, route } = defineModule("Onboarding");

const materialFields = {
  title: str({ maxLength: 200 }),
  description: str({ maxLength: 500 }),
  type: enumOf(MATERIAL_TYPES, { default: "DOCUMENT" }),
  section: enumOf(MATERIAL_SECTIONS, { default: "COMPANY" }),
  url: str({ format: "uri", description: "https link for LINK, VIDEO or SLIDES. Send \"\" to clear." }),
  body: str({ maxLength: 20000, description: "Text for a PAGE." }),
  document: binary("Uploaded file for a DOCUMENT."),
  isRequired: bool({ default: true }),
  requiresAcknowledgement: bool({ default: false, description: "The employee must sign it off." }),
  estimatedMinutes: int({ minimum: 1, maximum: 600 }),
  sortOrder: int({ minimum: 0 }),
  isActive: bool(),
};

const checklist = looseObj("The run (start and due dates, progress) and each material with its status.");

route("get", "/api/onboarding/config", {
  summary: "Whether file uploads are available",
  access: ["admin", "hr"],
  data: obj({ fileUploads: bool() }),
});

route("get", "/api/onboarding/materials", {
  summary: "List onboarding materials",
  access: "any",
  query: { includeArchived: { schema: bool({ default: false }), description: "Admin/HR only; ignored for others." } },
  data: arr(ref("OnboardingMaterial")),
});

route("post", "/api/onboarding/materials", {
  summary: "Add a material",
  access: ["admin", "hr"],
  description: "Multipart form: booleans and numbers are sent as text.",
  form: obj(materialFields, ["title"]),
  status: 201,
  data: ref("OnboardingMaterial"),
});

route("patch", "/api/onboarding/materials/reorder", {
  summary: "Save the order of materials",
  access: ["admin", "hr"],
  body: obj({ ids: arr(str(), { minItems: 1, maxItems: 500, description: "Material IDs in the new order." }) }, ["ids"]),
});

route("patch", "/api/onboarding/materials/{id}", {
  summary: "Update a material",
  access: ["admin", "hr"],
  form: obj({ ...materialFields, removeFile: bool({ description: "Remove the uploaded file (when switching to a link or page)." }) }),
  bodyRequired: false,
  data: ref("OnboardingMaterial"),
});

route("delete", "/api/onboarding/materials/{id}", {
  summary: "Delete a material",
  access: ["admin", "hr"],
  description: "A material someone has completed or signed is archived instead, so their records are kept.",
  data: obj({ archived: bool() }),
});

/* ---------------------------- Your checklist ---------------------------- */

route("get", "/api/onboarding/me", {
  summary: "Your onboarding checklist",
  access: "any",
  data: checklist,
});

route("post", "/api/onboarding/me/materials/{materialId}/open", {
  summary: "Record that you opened a material",
  access: "any",
});

route("post", "/api/onboarding/me/materials/{materialId}/complete", {
  summary: "Mark a material as done",
  access: "any",
  data: checklist,
});

route("delete", "/api/onboarding/me/materials/{materialId}/complete", {
  summary: "Mark a material as not done",
  access: "any",
  data: checklist,
});

route("post", "/api/onboarding/me/materials/{materialId}/acknowledge", {
  summary: "Sign off a material",
  access: "any",
  description: "`fullName` must match your profile name. Stored with the time and IP address; can't be undone.",
  body: obj({ fullName: str({ minLength: 2, maxLength: 255 }), agree: bool({ enum: [true] }) }, ["fullName", "agree"]),
  data: checklist,
});

/* --------------------------- Team progress --------------------------- */

route("get", "/api/onboarding/assignments", {
  summary: "List onboarding progress",
  access: ["admin", "hr", "manager"],
  description: "Managers see only their direct reports.",
  query: {
    status: { schema: enumOf(["all", "in_progress", "overdue", "completed"], { default: "all" }) },
    search: { schema: str({ maxLength: 100 }) },
  },
  data: arr(looseObj("A person's onboarding run and progress.")),
});

route("get", "/api/onboarding/assignments/{employeeId}", {
  summary: "One person's checklist",
  access: ["admin", "hr", "manager"],
  pathNotes: { employeeId: "Employee ID. Managers: direct reports only." },
  data: checklist,
});

route("get", "/api/onboarding/candidates", {
  summary: "People who can be put on onboarding",
  access: ["admin", "hr"],
  query: { search: { schema: str({ maxLength: 100 }) } },
  data: arr(ref("EmployeeSummary")),
});

route("post", "/api/onboarding/assignments", {
  summary: "Start onboarding",
  access: ["admin", "hr"],
  body: obj(
    {
      employeeIds: arr(uuid(), { minItems: 1, maxItems: 200 }),
      startDate: date(),
      dueDate: date(),
    },
    ["employeeIds"]
  ),
  status: 201,
  data: looseObj("Who was started and who was skipped.", { started: arr(uuid()) }),
});

route("patch", "/api/onboarding/assignments/{employeeId}", {
  summary: "Change the due date",
  access: ["admin", "hr"],
  body: obj({ dueDate: date() }, ["dueDate"]),
  data: checklist,
});

route("delete", "/api/onboarding/assignments/{employeeId}", {
  summary: "Remove a person's onboarding",
  access: ["admin", "hr"],
  description: "Refused when the run has sign-offs, so those records are kept.",
  errors: { 409: "The run has sign-offs" },
});

export default paths;
