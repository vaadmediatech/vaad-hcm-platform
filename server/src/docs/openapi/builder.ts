/**
 * Small helpers for writing the OpenAPI document by hand.
 *
 * Each module's routes are described in `paths/<module>.ts` with `op()`, which
 * adds what every endpoint shares: the bearer-token requirement, the roles that
 * may call it, path parameters, and the standard error responses. When you add
 * or change a route, update the matching file there (and PERMISSIONS.md).
 */

export type Schema = Record<string, unknown>;
export type Role = "admin" | "hr" | "manager" | "employee";

/** Who may call the endpoint. "any" = any signed-in user, "public" = no token. */
export type Access = Role[] | "any" | "public";

export interface QueryParam {
  schema: Schema;
  description?: string;
  required?: boolean;
}

export interface OpSpec {
  summary: string;
  description?: string;
  access: Access;
  /** Query string parameters by name. */
  query?: Record<string, QueryParam>;
  /** Extra notes on path parameters, by name. Every `{name}` in the path is added automatically. */
  pathNotes?: Record<string, string>;
  /** JSON request body. */
  body?: Schema;
  /** multipart/form-data request body (file uploads). */
  form?: Schema;
  bodyRequired?: boolean;
  /** Schema of `data` in the success envelope. */
  data?: Schema;
  /** Success status (default 200). */
  status?: number;
  successDescription?: string;
  /** A response that is not the usual `{ success, message, data }` envelope. */
  rawResponse?: Schema;
  /** Extra error responses, e.g. { 409: "Already reviewed" }. */
  errors?: Record<number, string>;
}

/* ------------------------------------------------------------------ */
/* Schema shorthands                                                   */
/* ------------------------------------------------------------------ */

export const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` });

export const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });
export const uuid = (extra: Schema = {}): Schema => ({ type: "string", format: "uuid", ...extra });
export const date = (extra: Schema = {}): Schema => ({ type: "string", format: "date", example: "2027-01-31", ...extra });
export const dateTime = (extra: Schema = {}): Schema => ({ type: "string", format: "date-time", ...extra });
export const int = (extra: Schema = {}): Schema => ({ type: "integer", ...extra });
export const num = (extra: Schema = {}): Schema => ({ type: "number", ...extra });
export const bool = (extra: Schema = {}): Schema => ({ type: "boolean", ...extra });
export const enumOf = (values: readonly string[], extra: Schema = {}): Schema => ({ type: "string", enum: [...values], ...extra });
export const arr = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
export const nullable = (schema: Schema): Schema => ({ ...schema, nullable: true });
export const binary = (description = "The file"): Schema => ({ type: "string", format: "binary", description });

/** An object whose listed `required` keys must be present. */
export const obj = (properties: Record<string, Schema>, required: string[] = [], extra: Schema = {}): Schema => ({
  type: "object",
  properties,
  ...(required.length ? { required } : {}),
  ...extra,
});

/** A loosely described object: the shape is documented in prose only. */
export const looseObj = (description: string, properties: Record<string, Schema> = {}): Schema => ({
  type: "object",
  description,
  properties,
  additionalProperties: true,
});

/** `{ items, pagination }`-style paged result. */
export const paged = (item: Schema, key = "items"): Schema =>
  obj({ [key]: arr(item), pagination: ref("Pagination") });

/* Common query parameters */
export const pageQuery = (defaultLimit = 10, maxLimit = 100): Record<string, QueryParam> => ({
  page: { schema: int({ minimum: 1, default: 1 }) },
  limit: { schema: int({ minimum: 1, maximum: maxLimit, default: defaultLimit }) },
});
export const searchQuery: Record<string, QueryParam> = {
  search: { schema: str(), description: "Free-text search." },
};

/* ------------------------------------------------------------------ */
/* Operation builder                                                   */
/* ------------------------------------------------------------------ */

const ERROR_TEXT: Record<number, string> = {
  400: "Validation failed (`code: VALIDATION_ERROR`, field messages in `detail`)",
  401: "Missing, expired or revoked token",
  403: "Your role may not do this, or the record is not yours to see",
  404: "Not found",
};

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: ref("Error") } },
});

const accessText = (access: Access): string => {
  if (access === "public") return "**Access:** public (no token).";
  if (access === "any") return "**Access:** any signed-in user.";
  return `**Roles:** ${access.join(", ")}.`;
};

export const op = (tag: string, path: string, spec: OpSpec) => {
  const parameters: Schema[] = [];

  for (const match of path.matchAll(/\{(\w+)\}/g)) {
    const name = match[1];
    parameters.push({
      name,
      in: "path",
      required: true,
      schema: str(),
      ...(spec.pathNotes?.[name] ? { description: spec.pathNotes[name] } : {}),
    });
  }

  for (const [name, param] of Object.entries(spec.query ?? {})) {
    parameters.push({
      name,
      in: "query",
      required: param.required ?? false,
      schema: param.schema,
      ...(param.description ? { description: param.description } : {}),
    });
  }

  const status = spec.status ?? 200;
  const successSchema =
    spec.rawResponse ??
    obj({
      success: bool({ example: true }),
      message: str(),
      ...(spec.data ? { data: spec.data } : {}),
    });

  const responses: Record<string, unknown> = {
    [status]: {
      description: spec.successDescription ?? "Success",
      content: { "application/json": { schema: successSchema } },
    },
  };

  const errorCodes = new Set<number>();
  if (spec.body || spec.form || spec.query || /\{\w+\}/.test(path)) errorCodes.add(400);
  if (spec.access !== "public") errorCodes.add(401);
  if (Array.isArray(spec.access) || (spec.pathNotes && spec.access !== "public")) errorCodes.add(403);
  if (/\{\w+\}/.test(path)) errorCodes.add(404);
  for (const code of errorCodes) responses[code] = errorResponse(ERROR_TEXT[code]);
  for (const [code, text] of Object.entries(spec.errors ?? {})) responses[code] = errorResponse(text);

  const description = [accessText(spec.access), spec.description].filter(Boolean).join("\n\n");

  const operation: Record<string, unknown> = {
    tags: [tag],
    summary: spec.summary,
    description,
    ...(parameters.length ? { parameters } : {}),
    responses,
    ...(spec.access === "public" ? { security: [] } : {}),
  };

  if (spec.body) {
    operation.requestBody = {
      required: spec.bodyRequired ?? true,
      content: { "application/json": { schema: spec.body } },
    };
  } else if (spec.form) {
    operation.requestBody = {
      required: spec.bodyRequired ?? true,
      content: { "multipart/form-data": { schema: spec.form } },
    };
  }

  return operation;
};

export type PathItem = Record<string, ReturnType<typeof op>>;
export type Paths = Record<string, PathItem>;

/** Builds the path map for one tag: `route("get", "/api/x", {...})`. */
export const defineModule = (tag: string) => {
  const paths: Paths = {};
  const route = (method: "get" | "post" | "put" | "patch" | "delete", path: string, spec: OpSpec) => {
    paths[path] ??= {};
    paths[path][method] = op(tag, path, spec);
  };
  return { paths, route };
};
