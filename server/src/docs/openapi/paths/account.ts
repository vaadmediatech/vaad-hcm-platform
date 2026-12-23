/** Settings, notifications, dashboard and locations. */
import {
  arr, binary, bool, defineModule, enumOf, int, looseObj, nullable, obj, pageQuery, ref, str, type Paths,
} from "../builder.ts";
import { NOTIFICATION_TYPES } from "../schemas.ts";

/* ------------------------------- Settings ------------------------------- */

const settings = defineModule("Settings");

const organization = obj({
  name: str(),
  industry: nullable(str()),
  email: nullable(str()),
  company_size: nullable(str()),
  phone: nullable(str()),
  website: nullable(str()),
  street_address: nullable(str()),
  city: nullable(str()),
  state: nullable(str()),
  country: nullable(str()),
  logo_url: nullable(str({ description: "Signed URL." })),
});

settings.route("patch", "/api/settings/profile", {
  summary: "Update your own profile",
  access: "any",
  description: "`email` and `job_title` can only be changed by admin/HR (on their own profile).",
  body: obj({
    first_name: str({ minLength: 2, maxLength: 50 }),
    last_name: str({ minLength: 2, maxLength: 50 }),
    middle_name: str({ maxLength: 50, description: "\"\" clears it." }),
    email: str({ format: "email", maxLength: 100 }),
    phone: str({ example: "08031234567", description: "Nigerian number (+234 or 0). \"\" clears it." }),
    job_title: str({ minLength: 2, maxLength: 100 }),
  }),
  data: ref("UserSummary"),
});

settings.route("patch", "/api/settings/profile/avatar", {
  summary: "Upload your profile photo",
  access: "any",
  description: "Image up to 2 MB.",
  form: obj({ avatar: binary("JPEG, PNG or WebP image.") }, ["avatar"]),
  data: obj({ avatar_url: str() }),
  errors: { 413: "File too large" },
});

settings.route("delete", "/api/settings/profile/avatar", {
  summary: "Remove your profile photo",
  access: "any",
  data: obj({ avatar_url: nullable(str()) }),
});

settings.route("get", "/api/settings/notifications", {
  summary: "Your notification preferences",
  access: "any",
  data: arr(ref("NotificationPreference")),
});

settings.route("put", "/api/settings/notifications", {
  summary: "Save your notification preferences",
  access: "any",
  description: "SECURITY notifications can't be turned off.",
  body: obj({ preferences: arr(ref("NotificationPreference"), { maxItems: 20 }) }, ["preferences"]),
  data: arr(ref("NotificationPreference")),
});

settings.route("get", "/api/settings/security", {
  summary: "Your security overview",
  access: "any",
  data: looseObj("Password last changed, active sessions and similar."),
});

settings.route("get", "/api/settings/integrations", {
  summary: "Status of email and file storage",
  access: ["admin", "hr"],
  data: looseObj("Whether SMTP and storage are configured."),
});

settings.route("post", "/api/settings/integrations/email/test", {
  summary: "Send yourself a test email",
  access: ["admin", "hr"],
  data: obj({ sentTo: str({ format: "email" }) }),
});

settings.route("get", "/api/settings/organization", {
  summary: "Organization settings",
  access: "any",
  data: organization,
});

settings.route("patch", "/api/settings/organization", {
  summary: "Update organization settings",
  access: ["admin", "hr"],
  description: "Optional text fields are cleared with \"\". A website without https:// gets it added.",
  body: obj({
    name: str({ minLength: 2, maxLength: 255 }),
    industry: str({ maxLength: 100 }),
    email: str({ format: "email" }),
    company_size: str({ maxLength: 50 }),
    phone: str({ maxLength: 20 }),
    website: str({ maxLength: 255, example: "vaadmedia.com" }),
    street_address: str({ maxLength: 255 }),
    city: str({ maxLength: 100 }),
    state: str({ maxLength: 100 }),
    country: str({ maxLength: 100 }),
  }),
  data: organization,
});

settings.route("patch", "/api/settings/organization/logo", {
  summary: "Upload the company logo",
  access: ["admin", "hr"],
  description: "Image up to 2 MB.",
  form: obj({ logo: binary("JPEG, PNG or WebP image.") }, ["logo"]),
  data: organization,
  errors: { 413: "File too large" },
});

settings.route("delete", "/api/settings/organization/logo", {
  summary: "Remove the company logo",
  access: ["admin", "hr"],
  data: organization,
});

settings.route("get", "/api/settings/branding", {
  summary: "Company name and logo for the sign-in page",
  access: "public",
  data: obj({ name: nullable(str()), logo_url: nullable(str()) }),
});

/* ----------------------------- Notifications ---------------------------- */

const notifications = defineModule("Notifications");
const idNote = { id: "Notification ID. Someone else's ID returns 404 `NOTIFICATION_NOT_FOUND`." };

notifications.route("get", "/api/notifications", {
  summary: "Your notifications",
  access: "any",
  query: {
    ...pageQuery(20, 50),
    unreadOnly: { schema: bool({ default: false }) },
    type: { schema: enumOf(NOTIFICATION_TYPES) },
  },
  rawResponse: obj({
    success: bool({ example: true }),
    data: arr(ref("Notification")),
    unreadCount: int(),
    pagination: ref("Pagination"),
  }),
});

notifications.route("get", "/api/notifications/unread-count", {
  summary: "Number of unread notifications",
  access: "any",
  description: "The client polls this every 10 seconds.",
  data: obj({ count: int() }),
});

notifications.route("patch", "/api/notifications/read-all", {
  summary: "Mark all as read",
  access: "any",
});

notifications.route("delete", "/api/notifications/read", {
  summary: "Delete all read notifications",
  access: "any",
});

notifications.route("patch", "/api/notifications/{id}/read", {
  summary: "Mark one as read",
  access: "any",
  pathNotes: idNote,
  data: ref("Notification"),
});

notifications.route("patch", "/api/notifications/{id}/unread", {
  summary: "Mark one as unread",
  access: "any",
  pathNotes: idNote,
  data: ref("Notification"),
});

notifications.route("delete", "/api/notifications/{id}", {
  summary: "Delete one",
  access: "any",
  pathNotes: idNote,
});

/* ------------------------------- Dashboard ------------------------------ */

const dashboard = defineModule("Dashboard");
const scoped = "Scoped by role: admin/HR the whole company, managers their direct reports, employees themselves.";

dashboard.route("get", "/api/dashboard/stats", {
  summary: "Dashboard figures",
  access: "any",
  description: `${scoped} The shape depends on the role.`,
  data: looseObj("Role-specific dashboard figures."),
});

dashboard.route("get", "/api/dashboard/employees-by-department", {
  summary: "Headcount per department",
  access: "any",
  description: scoped,
  data: arr(obj({ department: str(), employees: int() })),
});

dashboard.route("get", "/api/dashboard/leave-overview", {
  summary: "Leave overview for the dashboard",
  access: "any",
  description: scoped,
  data: looseObj("Leave figures for the dashboard."),
});

/* ------------------------------- Locations ------------------------------ */

const locations = defineModule("Locations");
const place = obj({ id: str(), name: str(), code: str({ example: "NG" }) });

locations.route("get", "/api/locations/countries", {
  summary: "List countries",
  access: "public",
  description: "Uses a third-party API. Not rate-limited yet (PERMISSIONS.md Q8).",
  data: arr(place),
});

locations.route("get", "/api/locations/countries/{countryCode}/states", {
  summary: "List a country's states",
  access: "public",
  pathNotes: { countryCode: "ISO 3166-1 alpha-2, e.g. NG." },
  data: arr(place),
});

locations.route("get", "/api/locations/countries/{countryCode}/states/{stateCode}/cities", {
  summary: "List a state's cities",
  access: "public",
  pathNotes: { countryCode: "e.g. NG", stateCode: "e.g. LA" },
  data: arr(obj({ id: str(), name: str() })),
  errors: { 502: "The location provider failed" },
});

const paths: Paths = { ...settings.paths, ...notifications.paths, ...dashboard.paths, ...locations.paths };
export default paths;
