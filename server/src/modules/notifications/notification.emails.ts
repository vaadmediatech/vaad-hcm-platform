import type { MailMessage } from "../../config/mailer.ts";
import { button, clientUrl, companyName, escapeHtml, layout } from "../../utils/emailTemplate.ts";

/** Email copy of an in-app notification, for people who turned on email for its category. */
export const notificationEmail = async (input: {
  to: string;
  firstName: string;
  title: string;
  message: string;
  link?: string | null;
}): Promise<MailMessage> => {
  const company = await companyName();
  const url = `${clientUrl()}${input.link?.startsWith("/") ? input.link : "/notifications"}`;
  const settingsUrl = `${clientUrl()}/settings/notifications`;

  const text = [
    `Hi ${input.firstName},`,
    "",
    input.title,
    input.message,
    "",
    `Open in ${company}: ${url}`,
    "",
    `You get this email because email is on for this kind of notification. Change it at ${settingsUrl}`,
  ].join("\n");

  const html = layout(
    company,
    input.title,
    `<p style="margin:0 0 12px;">Hi ${escapeHtml(input.firstName)},</p>
<p style="margin:0;">${escapeHtml(input.message)}</p>
${button(url, `Open in ${company}`)}
<p style="margin:0;font-size:12px;color:#6b7280;">You get this email because email is on for this kind of notification. <a href="${escapeHtml(settingsUrl)}" style="color:#1078A9;">Change your notification settings</a>.</p>`
  );

  return { to: input.to, subject: input.title, text, html };
};
