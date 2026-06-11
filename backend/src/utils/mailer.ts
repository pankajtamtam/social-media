import nodemailer, { type Transporter } from 'nodemailer';
import { env, logger } from '../config';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  if (!env.mail.host) {
    // Dev fallback: log to stdout. Useful for `make seed` + forgot-password
    // flows when no SMTP is configured.
    transporter = nodemailer.createTransport({ jsonTransport: true });
    logger.warn('mailer: no SMTP_HOST configured — emails will be logged to stdout only');
  } else {
    transporter = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
    });
  }
  return transporter;
}

export async function sendMail(msg: MailMessage): Promise<void> {
  const t = getTransporter();
  const info = await t.sendMail({
    from:    env.mail.from,
    to:      msg.to,
    subject: msg.subject,
    text:    msg.text,
    html:    msg.html,
  });

  if (!env.mail.host) {
    logger.info({ to: msg.to, subject: msg.subject, jsonTransport: info.message }, 'mailer: stdout');
  } else {
    logger.info({ to: msg.to, subject: msg.subject, messageId: info.messageId }, 'mailer: sent');
  }
}
