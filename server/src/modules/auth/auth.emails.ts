import type { MailMessage } from "../../config/mailer.ts";
import { button, clientUrl, companyName, escapeHtml, formatWhen, layout } from "../../utils/emailTemplate.ts";

export { clientUrl };

export const passwordResetEmail = async (input: {
  to: string;
  firstName: string;
  resetUrl: string;
  minutesValid: number;
}): Promise<MailMessage> => {
  const company = await companyName();
  const subject = `Reset your ${company} password`;

  const text = [
    `Hi ${input.firstName},`,
    "",
    `We received a request to reset the password for your ${company} account.`,
    `Open this link to choose a new password. It works once and expires in ${input.minutesValid} minutes:`,
    "",
    input.resetUrl,
    "",
    "If you didn't ask for this, you can ignore this email. Your password stays the same.",
  ].join("\n");

  const html = layout(
    company,
    "Reset your password",
    `<p style="margin:0 0 12px;">Hi ${escapeHtml(input.firstName)},</p>
<p style="margin:0;">We received a request to reset the password for your ${escapeHtml(company)} account. Choose a new one with the button below.</p>
${button(input.resetUrl, "Choose a new password")}
<p style="margin:0 0 12px;font-size:13px;color:#4b5563;">The link works once and expires in ${input.minutesValid} minutes. If the button doesn't work, paste this address into your browser:<br>
<a href="${escapeHtml(input.resetUrl)}" style="color:#1078A9;word-break:break-all;">${escapeHtml(input.resetUrl)}</a></p>
<p style="margin:0;font-size:13px;color:#4b5563;">If you didn't ask for this, you can ignore this email. Your password stays the same.</p>`
  );

  return { to: input.to, subject, text, html };
};

export const passwordChangedEmail = async (input: {
  to: string;
  firstName: string;
  when: Date;
  viaReset: boolean;
}): Promise<MailMessage> => {
  const company = await companyName();
  const subject = `Your ${company} password was changed`;
  const when = formatWhen(input.when);
  const how = input.viaReset ? "with a password reset link" : "from your account settings";
  const forgotUrl = `${clientUrl()}/forgot-password`;

  const text = [
    `Hi ${input.firstName},`,
    "",
    `The password for your ${company} account was changed ${how} on ${when}.`,
    input.viaReset
      ? "For your security, every device that was signed in has been signed out."
      : "Your other signed-in devices have been signed out.",
    "",
    `If this wasn't you, reset your password now at ${forgotUrl} and tell your administrator.`,
  ].join("\n");

  const html = layout(
    company,
    "Your password was changed",
    `<p style="margin:0 0 12px;">Hi ${escapeHtml(input.firstName)},</p>
<p style="margin:0 0 12px;">The password for your ${escapeHtml(company)} account was changed ${how} on <strong>${escapeHtml(when)}</strong>.</p>
<p style="margin:0 0 12px;">${input.viaReset ? "For your security, every device that was signed in has been signed out." : "Your other signed-in devices have been signed out."}</p>
<p style="margin:0;font-size:13px;color:#4b5563;">If this wasn't you, <a href="${escapeHtml(forgotUrl)}" style="color:#1078A9;">reset your password now</a> and tell your administrator.</p>`
  );

  return { to: input.to, subject, text, html };
};
