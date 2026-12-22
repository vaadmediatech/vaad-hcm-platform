import prisma from "../../config/prisma.ts";
import { isMailConfigured, sendMail } from "../../config/mailer.ts";
import { deleteFromStorage, isStorageConfigured } from "../../config/storage.ts";
import { AppError } from "../../errors/appError.ts";
import { button, clientUrl, companyName, escapeHtml, layout } from "../../utils/emailTemplate.ts";

/** Removes the signed-in person's profile photo (back to initials). */
export const removeMyAvatar = async (employeeId: string) => {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { avatar_url: true },
  });
  if (!employee) throw new AppError("Employee profile not found", 404, "EMPLOYEE_PROFILE_NOT_FOUND");
  if (!employee.avatar_url) return;

  await prisma.employee.update({ where: { id: employeeId }, data: { avatar_url: null } });

  try {
    await deleteFromStorage(employee.avatar_url);
  } catch (error) {
    console.error("Failed to delete removed profile image:", error);
  }
};

/** Settings → Security: when the password last changed and when the account was created. */
export const getMySecurityOverview = async (employeeId: string) => {
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { password_changed_at: true, created_at: true, email: true },
  });
  if (!employee) throw new AppError("Employee profile not found", 404, "EMPLOYEE_PROFILE_NOT_FOUND");

  const activeSessions = await prisma.authSession.count({
    where: { employeeId, revokedAt: null, expiresAt: { gt: new Date() } },
  });

  return {
    passwordChangedAt: employee.password_changed_at,
    accountCreatedAt: employee.created_at,
    signInEmail: employee.email,
    activeSessions,
  };
};

/* Hide most of the SMTP login: enough to recognise it, not enough to reuse it. */
const maskAddress = (value: string | undefined) => {
  if (!value) return null;
  const [name, domain] = value.split("@");
  if (!domain) return `${value.slice(0, 3)}•••`;
  return `${name.slice(0, 2)}•••@${domain}`;
};

/** What the server is connected to (admin/HR). Never returns secrets. */
export const getIntegrationStatus = () => {
  const fromHeader = process.env.MAIL_FROM || process.env.SMTP_USER || "";
  const fromAddress = fromHeader.match(/<([^>]+)>/)?.[1] ?? fromHeader;
  const fromName = fromHeader.includes("<") ? fromHeader.split("<")[0].trim().replace(/^"|"$/g, "") : null;

  return {
    email: {
      configured: isMailConfigured(),
      host: process.env.SMTP_HOST || null,
      provider: /gmail|google/i.test(process.env.SMTP_HOST ?? "") ? "Google (Gmail)" : process.env.SMTP_HOST ? "SMTP" : null,
      fromName: fromName || null,
      fromAddress: maskAddress(fromAddress || undefined),
    },
    storage: {
      configured: isStorageConfigured(),
      provider: process.env.STORAGE_PROVIDER === "gcs" ? "Google Cloud Storage" : null,
      bucket: process.env.GOOGLE_CLOUD_STORAGE_BUCKET || process.env.STORAGE_BUCKET || null,
    },
    scheduledJobs: { enabled: process.env.ENABLE_CRON_JOBS !== "false" },
    appUrl: clientUrl(),
  };
};

/** Sends a test email to the signed-in admin/HR person, and reports SMTP errors plainly. */
export const sendTestEmail = async (employeeId: string) => {
  if (!isMailConfigured()) {
    throw new AppError(
      "Email isn't set up on the server yet. Add the SMTP settings to the server's .env file.",
      409,
      "MAIL_NOT_CONFIGURED"
    );
  }

  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { email: true, first_name: true },
  });
  if (!employee) throw new AppError("Employee profile not found", 404, "EMPLOYEE_PROFILE_NOT_FOUND");

  const company = await companyName();
  const settingsUrl = `${clientUrl()}/settings/integrations`;

  try {
    await sendMail({
      to: employee.email,
      subject: `Test email from ${company}`,
      text: `Hi ${employee.first_name},\n\nThis is a test from ${company}. Email delivery is working: password reset links and notification emails will reach your team.\n\n${settingsUrl}`,
      html: layout(
        company,
        "Email delivery is working",
        `<p style="margin:0 0 12px;">Hi ${escapeHtml(employee.first_name)},</p>
<p style="margin:0;">This is a test from ${escapeHtml(company)}. Password reset links and notification emails will reach your team.</p>
${button(settingsUrl, "Back to settings")}`
      ),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const hint = /Invalid login|535|Username and Password not accepted/i.test(detail)
      ? "The mail server refused the username or password. For Gmail, use an app password."
      : /ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(detail)
        ? "The server couldn't reach the mail server. Check SMTP_HOST and SMTP_PORT."
        : "The mail server refused the message.";
    throw new AppError(hint, 502, "MAIL_SEND_FAILED", { reason: detail.slice(0, 300) });
  }

  return { sentTo: employee.email };
};
