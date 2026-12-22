import type { Request } from "express";
import jwt from "jsonwebtoken";
import prisma from "../../config/prisma.ts";
import { AppError } from "../../errors/appError.ts";

/*
 * Server-side sessions. Every sign-in creates an AuthSession row and the access
 * token carries its id as `sid`. `authenticate` checks the row on each request,
 * so logging out, changing or resetting a password, or signing a device out from
 * Settings takes effect immediately instead of when the token expires.
 */

export const SESSION_HOURS = 12;
export const REMEMBERED_SESSION_DAYS = 30;

/** lastSeenAt is written at most this often, to keep requests cheap. */
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

/** Account statuses that may not sign in or keep using a session: deactivated, or exited. */
export const BLOCKED_STATUSES = ["inactive", "terminated", "resigned", "dismissed"];

export type RevokeReason =
  | "LOGOUT"
  | "SIGNED_OUT_REMOTELY"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET";

export interface AccessTokenPayload {
  id: string;
  email: string;
  role: string;
  sid: string;
}

const clientIp = (req: Request) => (req.ip ?? "").slice(0, 64) || null;
const clientAgent = (req: Request) => (req.get("user-agent") ?? "").slice(0, 512) || null;

export const createSession = async (
  employee: { id: string; email: string; role: string },
  req: Request,
  remember: boolean
) => {
  const lifetimeMs = remember
    ? REMEMBERED_SESSION_DAYS * 24 * 60 * 60 * 1000
    : SESSION_HOURS * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + lifetimeMs);

  const session = await prisma.authSession.create({
    data: {
      employeeId: employee.id,
      expiresAt,
      remember,
      ipAddress: clientIp(req),
      userAgent: clientAgent(req),
    },
    select: { id: true },
  });

  const payload: AccessTokenPayload = {
    id: employee.id,
    email: employee.email,
    role: employee.role,
    sid: session.id,
  };

  const token = jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, {
    expiresIn: Math.floor(lifetimeMs / 1000),
  });

  return { token, sessionId: session.id, expiresAt };
};

const sessionEnded = (code: string, message: string) => new AppError(message, 401, code);

/**
 * Checks a bearer token and its session. Returns the signed-in person, or throws
 * a 401 whose code tells the client why (so it can say so on the login page).
 */
export const resolveSession = async (token: string) => {
  let payload: Partial<AccessTokenPayload>;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as Partial<AccessTokenPayload>;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw sessionEnded("SESSION_EXPIRED", "Your session has expired. Please sign in again.");
    }
    throw sessionEnded("AUTH_INVALID_TOKEN", "Invalid token.");
  }

  // Tokens issued before server-side sessions have no sid: ask for a fresh sign-in.
  if (!payload.sid || !payload.id) {
    throw sessionEnded("SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  }

  const session = await prisma.authSession.findUnique({
    where: { id: payload.sid },
    select: {
      id: true,
      employeeId: true,
      expiresAt: true,
      revokedAt: true,
      revokedReason: true,
      lastSeenAt: true,
      employee: { select: { id: true, email: true, role: true, status: true } },
    },
  });

  if (!session || session.employeeId !== payload.id) {
    throw sessionEnded("SESSION_REVOKED", "You have been signed out. Please sign in again.");
  }

  if (session.revokedAt) {
    const passwordChanged =
      session.revokedReason === "PASSWORD_CHANGED" || session.revokedReason === "PASSWORD_RESET";
    throw passwordChanged
      ? sessionEnded("SESSION_PASSWORD_CHANGED", "Your password was changed. Please sign in with the new one.")
      : sessionEnded("SESSION_REVOKED", "You have been signed out. Please sign in again.");
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    throw sessionEnded("SESSION_EXPIRED", "Your session has expired. Please sign in again.");
  }

  if (BLOCKED_STATUSES.includes(session.employee.status)) {
    throw sessionEnded("AUTH_ACCOUNT_DISABLED", "Your account is inactive. Contact your administrator.");
  }

  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    // Best effort: a failed touch must not fail the request.
    prisma.authSession
      .update({ where: { id: session.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }

  return {
    sessionId: session.id,
    user: {
      id: session.employee.id,
      email: session.employee.email,
      role: session.employee.role as "admin" | "hr" | "manager" | "employee",
    },
  };
};

/**
 * Ends the session a token belongs to. Accepts expired tokens (a sign-out after
 * expiry is still a sign-out) and never throws: logging out always succeeds.
 */
export const revokeSessionForToken = async (token: string | undefined) => {
  if (!token) return;
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET!, {
      ignoreExpiration: true,
    }) as Partial<AccessTokenPayload>;
    if (!payload.sid || !payload.id) return;

    await prisma.authSession.updateMany({
      where: { id: payload.sid, employeeId: payload.id, revokedAt: null },
      data: { revokedAt: new Date(), revokedReason: "LOGOUT" },
    });
  } catch {
    // Bad signature or unknown session: nothing to end.
  }
};

/** Ends every active session of a person, optionally keeping one (the current device). */
export const revokeAllSessions = async (
  employeeId: string,
  reason: RevokeReason,
  keepSessionId?: string
) => {
  const result = await prisma.authSession.updateMany({
    where: {
      employeeId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      ...(keepSessionId ? { id: { not: keepSessionId } } : {}),
    },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
  return result.count;
};

/* ---------- "Where you're signed in" (Settings → Security) ---------- */

const describeAgent = (agent: string | null) => {
  if (!agent) return { browser: "Unknown browser", os: "Unknown device" };

  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /OPR\/|Opera/.test(agent)
      ? "Opera"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Chrome\//.test(agent)
          ? "Chrome"
          : /Safari\//.test(agent)
            ? "Safari"
            : /PostmanRuntime|curl|axios|node/i.test(agent)
              ? "API client"
              : "Unknown browser";

  const os = /Windows/.test(agent)
    ? "Windows"
    : /iPhone|iPad|iPod/.test(agent)
      ? "iOS"
      : /Android/.test(agent)
        ? "Android"
        : /Mac OS X|Macintosh/.test(agent)
          ? "macOS"
          : /Linux/.test(agent)
            ? "Linux"
            : "Unknown device";

  const mobile = /Mobile|iPhone|Android/.test(agent);
  return { browser, os, mobile };
};

export const listMySessions = async (employeeId: string, currentSessionId: string) => {
  const sessions = await prisma.authSession.findMany({
    where: { employeeId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      lastSeenAt: true,
      expiresAt: true,
      ipAddress: true,
      userAgent: true,
      remember: true,
    },
  });

  return sessions
    .map(({ userAgent, ...session }) => ({
      ...session,
      ...describeAgent(userAgent),
      current: session.id === currentSessionId,
    }))
    .sort((a, b) => Number(b.current) - Number(a.current));
};

export const revokeMySession = async (employeeId: string, sessionId: string) => {
  const result = await prisma.authSession.updateMany({
    where: { id: sessionId, employeeId, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: "SIGNED_OUT_REMOTELY" },
  });
  if (result.count === 0) {
    throw new AppError("That session has already ended.", 404, "SESSION_NOT_FOUND");
  }
};
