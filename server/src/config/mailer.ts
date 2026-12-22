import nodemailer, { type Transporter } from "nodemailer";

/*
 * Outgoing email over SMTP (Google Workspace, Gmail with an app password,
 * SendGrid, Mailgun, Amazon SES and others all offer SMTP).
 *
 *   SMTP_HOST, SMTP_PORT (587, or 465 with SMTP_SECURE=true), SMTP_USER, SMTP_PASS
 *   MAIL_FROM   e.g. "VAAD HR <no-reply@example.com>" (defaults to SMTP_USER)
 *
 * Without SMTP_HOST nothing is sent. Outside production the message is printed
 * to the server console instead, so password-reset links can be tested locally.
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export const isMailConfigured = () => Boolean(process.env.SMTP_HOST);

let transporter: Transporter | null = null;

const getTransporter = () => {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return transporter;
};

/** Sends one email. Throws if the SMTP server refuses it. */
export const sendMail = async (message: MailMessage) => {
  if (!isMailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      console.warn(`[mail] SMTP is not configured; "${message.subject}" was not sent.`);
    } else {
      console.info(
        `\n[mail] SMTP is not configured; printing instead of sending.\n` +
          `  To: ${message.to}\n  Subject: ${message.subject}\n\n${message.text}\n`
      );
    }
    return;
  }

  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    ...message,
  });
  console.info(`[mail] Sent "${message.subject}" to ${message.to}`);
};

/** Email is a side effect: log a failure, never let it fail the request that caused it. */
export const sendMailSafely = async (message: MailMessage) => {
  try {
    await sendMail(message);
  } catch (error) {
    console.error(`[mail] Failed to send "${message.subject}":`, error);
  }
};
