import type { Request } from "express";
import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../../config/prisma.ts";
import { getAvatarUrl } from "../../config/storage.ts";
import { sendMailSafely } from "../../config/mailer.ts";
import { AppError } from "../../errors/appError.ts";
import { notifySafely } from "../notifications/notification.service.ts";
import { clientUrl, passwordChangedEmail, passwordResetEmail } from "./auth.emails.ts";
import {
  BLOCKED_STATUSES,
  createSession,
  revokeAllSessions,
  revokeSessionForToken,
} from "./auth.sessions.ts";

const BCRYPT_ROUNDS = 10;

/** How long a password-reset link works. */
export const RESET_TOKEN_MINUTES = 30;

/* A real hash to compare against when the email is unknown, so a wrong email
   and a wrong password take the same time (no account discovery by timing). */
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

const invalidCredentials = () =>
  new AppError("Invalid email or password.", 401, "AUTH_INVALID_CREDENTIALS");

/** Exact match first, then case-insensitive (older accounts may differ in case). */
const findEmployeeByEmail = async (email: string) => {
  const exact = await prisma.employee.findUnique({ where: { email } });
  if (exact) return exact;
  return prisma.employee.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
};

export const loginUser = async (
  email: string,
  password: string,
  remember: boolean,
  req: Request
) => {
  const employee = await findEmployeeByEmail(email.trim());

  const isMatch = await bcrypt.compare(password, employee?.password_hash ?? DUMMY_HASH);
  if (!employee || !isMatch) throw invalidCredentials();

  if (BLOCKED_STATUSES.includes(employee.status)) {
    throw new AppError(
      "Your account is inactive. Contact your administrator.",
      403,
      "AUTH_ACCOUNT_DISABLED"
    );
  }

  const { token, expiresAt } = await createSession(employee, req, remember);

  return {
    data: {
      user: {
        id: employee.id,
        email: employee.email,
        role: employee.role,
        first_name: employee.first_name,
        last_name: employee.last_name,
        avatar_url: await getAvatarUrl(employee.avatar_url),
      },
      token,
      expiresAt,
    },
  };
};

/** Ends the session of the token in the Authorization header. Always succeeds. */
export const logoutUser = async (authHeader: string | undefined) => {
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;
  await revokeSessionForToken(token);
};

type JwtPayload = {
  id: string;
  email: string;
  role: string;
};

export const refreshAccessToken = async (authHeader: string) => {
  if (!authHeader) {
    throw new AppError("No token provided", 401, "AUTH_NO_TOKEN");
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    throw new AppError("Invalid token format", 401, "AUTH_INVALID_TOKEN_FORMAT");
  }

  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET!);

  const payload = decoded as JwtPayload;

  // No session id: `authenticate` rejects this token, so it cannot outlive a logout.
  return jwt.sign(
    { id: payload.id, email: payload.email, role: payload.role },
    process.env.JWT_ACCESS_SECRET!,
    { expiresIn: "8h" }
  );
};

/* ---------- Password change and reset ---------- */

/* Written directly (not via createNotification): security notices can't be muted,
   and the detailed email is sent separately. */
const securityNotice = (employeeId: string, message: string) =>
  notifySafely(() =>
    prisma.notification.create({
      data: {
        user_id: employeeId,
        title: "Password changed",
        message,
        type: "SECURITY",
        link: "/settings/security",
      },
    })
  );

/**
 * Changes the signed-in person's password and signs out their other devices.
 * Returns how many other sessions were ended.
 */
export const changePassword = async (
  userId: string,
  currentSessionId: string | undefined,
  currentPassword: string,
  newPassword: string
) => {
  const employee = await prisma.employee.findUnique({ where: { id: userId } });

  const passwordMatch = await bcrypt.compare(currentPassword, employee?.password_hash ?? DUMMY_HASH);
  if (!employee || !passwordMatch) {
    throw new AppError("Current password is incorrect", 400, "AUTH_INCORRECT_CURRENT_PASSWORD");
  }

  const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await prisma.employee.update({
    where: { id: userId },
    data: { password_hash: newPasswordHash, password_changed_at: new Date() },
  });

  const signedOut = await revokeAllSessions(userId, "PASSWORD_CHANGED", currentSessionId);

  // A reset link requested earlier must not work after the password changed.
  await prisma.passwordResetToken.deleteMany({ where: { employeeId: userId, usedAt: null } });

  await securityNotice(
    userId,
    signedOut > 0
      ? `Your password was changed and ${signedOut} other ${signedOut === 1 ? "device was" : "devices were"} signed out.`
      : "Your password was changed."
  );
  void passwordChangedEmail({
    to: employee.email,
    firstName: employee.first_name,
    when: new Date(),
    viaReset: false,
  }).then(sendMailSafely);

  return { signedOut };
};

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/**
 * Starts a password reset. Always resolves the same way whether or not the email
 * belongs to anyone, so the response can't be used to discover accounts. The
 * email itself is sent in the background for the same reason (equal timing).
 */
export const requestPasswordReset = async (email: string) => {
  const employee = await findEmployeeByEmail(email);
  if (!employee || BLOCKED_STATUSES.includes(employee.status)) return;

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000);

  // Only the newest link works.
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { employeeId: employee.id, usedAt: null } }),
    prisma.passwordResetToken.create({
      data: { employeeId: employee.id, tokenHash: hashToken(token), expiresAt },
    }),
  ]);

  const resetUrl = `${clientUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  void passwordResetEmail({
    to: employee.email,
    firstName: employee.first_name,
    resetUrl,
    minutesValid: RESET_TOKEN_MINUTES,
  }).then(sendMailSafely);
};

const findUsableResetToken = async (token: string) => {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      employee: { select: { id: true, email: true, first_name: true, status: true } },
    },
  });

  if (!record || record.usedAt) {
    throw new AppError(
      "This reset link has already been used or is no longer valid. Request a new one.",
      400,
      "RESET_TOKEN_INVALID"
    );
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new AppError("This reset link has expired. Request a new one.", 400, "RESET_TOKEN_EXPIRED");
  }
  if (BLOCKED_STATUSES.includes(record.employee.status)) {
    throw new AppError(
      "Your account is inactive. Contact your administrator.",
      403,
      "AUTH_ACCOUNT_DISABLED"
    );
  }
  return record;
};

const maskEmail = (email: string) => {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const visible = name.length <= 2 ? name.slice(0, 1) : name.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(name.length - visible.length, 3))}@${domain}`;
};

/** Lets the reset page show who the link is for before asking for a password. */
export const verifyResetToken = async (token: string) => {
  const record = await findUsableResetToken(token);
  return {
    firstName: record.employee.first_name,
    email: maskEmail(record.employee.email),
    expiresAt: record.expiresAt,
  };
};

/** Sets a new password from a reset link, then signs out every device. */
export const resetPassword = async (token: string, newPassword: string) => {
  const record = await findUsableResetToken(token);
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    // Claim the token atomically: of two simultaneous submits, only one wins.
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count === 0) {
      throw new AppError(
        "This reset link has already been used. Request a new one.",
        400,
        "RESET_TOKEN_INVALID"
      );
    }

    await tx.employee.update({
      where: { id: record.employeeId },
      data: { password_hash: passwordHash, password_changed_at: now },
    });

    await tx.passwordResetToken.deleteMany({
      where: { employeeId: record.employeeId, usedAt: null },
    });

    await tx.authSession.updateMany({
      where: { employeeId: record.employeeId, revokedAt: null },
      data: { revokedAt: now, revokedReason: "PASSWORD_RESET" },
    });
  });

  await securityNotice(
    record.employeeId,
    "Your password was reset with an email link. Every device that was signed in has been signed out."
  );
  void passwordChangedEmail({
    to: record.employee.email,
    firstName: record.employee.first_name,
    when: now,
    viaReset: true,
  }).then(sendMailSafely);

  return { email: record.employee.email };
};
