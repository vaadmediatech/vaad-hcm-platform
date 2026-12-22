import prisma from "../config/prisma.ts";

/* Shared pieces for every email the app sends: one simple, mail-client-safe layout. */

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const clientUrl = () =>
  (process.env.CLIENT_URL?.trim() || "http://localhost:5173").replace(/\/$/, "");

export const companyName = async () => {
  try {
    const org = await prisma.organization.findFirst({ select: { name: true } });
    return org?.name?.trim() || "VAAD HR";
  } catch {
    return "VAAD HR";
  }
};

export const formatWhen = (date: Date) =>
  date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
    timeZoneName: "short",
  });

/* One simple, mail-client-safe layout (tables and inline styles only). */
export const layout = (company: string, heading: string, bodyHtml: string) => `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f4f6f8;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1f2937;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;">
<tr><td style="padding:28px 32px 0;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#1078A9;">${escapeHtml(company)}</td></tr>
<tr><td style="padding:8px 32px 0;font-size:22px;font-weight:600;color:#111827;">${escapeHtml(heading)}</td></tr>
<tr><td style="padding:16px 32px 28px;font-size:15px;line-height:1.6;">${bodyHtml}</td></tr>
</table>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#6b7280;">This is an automated message from ${escapeHtml(company)}. Please don't reply to it.</p>
</td></tr></table></body></html>`;

export const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr><td style="border-radius:8px;background:#1078A9;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;

