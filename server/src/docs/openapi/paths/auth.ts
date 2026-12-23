import { arr, bool, defineModule, obj, ref, str, dateTime } from "../builder.ts";

const { paths, route } = defineModule("Auth");

const newPassword = str({
  format: "password",
  minLength: 8,
  maxLength: 72,
  description: "8–72 characters with at least one letter and one number.",
});

route("post", "/api/auth/login", {
  summary: "Sign in and start a session",
  access: "public",
  description:
    "Rate-limited: 5 failed attempts per email and 30 per IP address every 15 minutes (429). " +
    "Exit statuses (inactive, resigned, dismissed, terminated) are refused with 401 `AUTH_ACCOUNT_DISABLED`.",
  body: obj(
    {
      email: str({ example: "admin@example.com" }),
      password: str({ format: "password", example: "password123" }),
      remember: bool({ default: false, description: "Keep the session for 30 days instead of 12 hours." }),
    },
    ["email", "password"]
  ),
  rawResponse: obj({
    status: str({ example: "200" }),
    success: str({ example: "true" }),
    data: obj({
      user: ref("UserSummary"),
      token: str({ description: "Bearer token. Send it as `Authorization: Bearer <token>`." }),
      expiresAt: dateTime(),
    }),
  }),
  errors: { 401: "Wrong email or password, or the account is disabled", 429: "Too many attempts" },
});

route("post", "/api/auth/logout", {
  summary: "End this device's session",
  access: "public",
  description: "Ends the session of the token in the Authorization header. Always 200, even if it had already ended.",
});

route("post", "/api/auth/refresh", {
  summary: "Get a fresh token for the current session",
  access: "public",
  description: "Send the current token in the Authorization header.",
  rawResponse: obj({ accessToken: str() }),
  errors: { 403: "Invalid token (`AUTH_INVALID_REFRESH_TOKEN`)" },
});

route("post", "/api/auth/change-password", {
  summary: "Change your password",
  access: "any",
  description: "Signs out every other device and voids unused reset links. This device stays signed in.",
  body: obj(
    {
      current_password: str({ format: "password" }),
      new_password: newPassword,
      confirm_password: str({ format: "password" }),
    },
    ["current_password", "new_password", "confirm_password"]
  ),
  rawResponse: obj({
    status: { type: "integer", example: 200 },
    code: str({ example: "PASSWORD_CHANGED" }),
    message: str(),
    detail: obj({ signedOutSessions: { type: "integer", description: "Number of other sessions ended." } }),
  }),
});

route("post", "/api/auth/forgot-password", {
  summary: "Email a password reset link",
  access: "public",
  description:
    "Always answers 200 with the same message, whether or not the account exists. " +
    "Rate-limited: 3 per email per hour, 20 per IP per 15 minutes.",
  body: obj({ email: str({ format: "email" }) }, ["email"]),
  errors: { 429: "Too many requests" },
});

route("post", "/api/auth/reset-password/verify", {
  summary: "Check a reset link before asking for a new password",
  access: "public",
  body: obj({ token: str({ description: "The token from the reset link (43 characters)." }) }, ["token"]),
  data: obj({ firstName: str() }),
  errors: { 429: "Too many requests" },
});

route("post", "/api/auth/reset-password", {
  summary: "Set a new password from a reset link",
  access: "public",
  description: "Links are single-use and valid for 30 minutes. Signs out every device.",
  body: obj(
    { token: str(), password: newPassword, confirm_password: str({ format: "password" }) },
    ["token", "password", "confirm_password"]
  ),
  errors: { 429: "Too many requests" },
});

route("get", "/api/auth/sessions", {
  summary: "List your signed-in devices",
  access: "any",
  data: arr(ref("Session")),
});

route("post", "/api/auth/sessions/revoke-others", {
  summary: "Sign out every other device",
  access: "any",
  data: obj({ signedOut: { type: "integer" } }),
});

route("delete", "/api/auth/sessions/{id}", {
  summary: "Sign out one of your devices",
  access: "any",
  pathNotes: { id: "Session ID. Another person's session returns 404 `SESSION_NOT_FOUND`." },
});

export default paths;
