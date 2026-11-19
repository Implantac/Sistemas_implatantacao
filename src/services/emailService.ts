import nodemailer from 'nodemailer';

type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

type PasswordResetEmailPayload = {
  to: string;
  resetUrl: string;
  expiresInMinutes: number;
};

type EmailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  fromEmail: string;
  fromName: string;
};

export type EmailDeliveryResult = {
  delivered: boolean;
  transport: 'smtp' | 'none';
  messageId?: string;
  reason?: string;
};

export type EmailDeliveryHealth = {
  configured: boolean;
  reachable: boolean;
  transport: 'smtp' | 'none';
  reason?: string;
};

let transporter: nodemailer.Transporter | null = null;
let cachedConfigSignature = '';

const buildEmailConfig = (): EmailConfig | null => {
  const host = process.env.SMTP_HOST?.trim();
  const fromEmail = process.env.FROM_EMAIL?.trim();

  if (!host || !fromEmail) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;

  return {
    host,
    port,
    secure,
    user: process.env.SMTP_USER?.trim() || undefined,
    pass: process.env.SMTP_PASS?.trim() || undefined,
    fromEmail,
    fromName: process.env.SMTP_FROM_NAME?.trim() || 'USE Sistemas',
  };
};

const getTransporter = (config: EmailConfig): nodemailer.Transporter => {
  const signature = JSON.stringify(config);
  if (transporter && cachedConfigSignature === signature) {
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.user && config.pass
      ? {
          user: config.user,
          pass: config.pass,
        }
      : undefined,
  });

  cachedConfigSignature = signature;
  return transporter;
};

export const isEmailDeliveryConfigured = (): boolean => Boolean(buildEmailConfig());

export const checkEmailDeliveryHealth = async (): Promise<EmailDeliveryHealth> => {
  const config = buildEmailConfig();

  if (!config) {
    return {
      configured: false,
      reachable: false,
      transport: 'none',
      reason: 'SMTP not configured',
    };
  }

  try {
    const smtpTransporter = getTransporter(config);
    await smtpTransporter.verify();

    return {
      configured: true,
      reachable: true,
      transport: 'smtp',
    };
  } catch (error) {
    return {
      configured: true,
      reachable: false,
      transport: 'smtp',
      reason: error instanceof Error ? error.message : 'SMTP verification failed',
    };
  }
};

export const sendEmail = async (payload: EmailPayload): Promise<EmailDeliveryResult> => {
  const config = buildEmailConfig();

  if (!config) {
    return {
      delivered: false,
      transport: 'none',
      reason: 'SMTP not configured',
    };
  }

  const smtpTransporter = getTransporter(config);
  const result = await smtpTransporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });

  return {
    delivered: true,
    transport: 'smtp',
    messageId: result.messageId,
  };
};

export const sendPasswordResetEmail = async (
  payload: PasswordResetEmailPayload
): Promise<EmailDeliveryResult> => {
  const subject = 'Redefinição de senha - USE Sistemas';
  const text = [
    'Recebemos uma solicitação para redefinir a sua senha.',
    `Use o link abaixo nas próximas ${payload.expiresInMinutes} minutos:`,
    payload.resetUrl,
    '',
    'Se você não solicitou essa alteração, ignore este email.',
  ].join('\n');

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;background:#f5f7fb;padding:32px;color:#1f2937;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;padding:32px;border:1px solid #e5e7eb;">
        <div style="margin-bottom:24px;">
          <div style="display:inline-block;padding:12px 16px;border-radius:14px;background:linear-gradient(135deg,#0f766e,#0891b2);color:#fff;font-weight:700;letter-spacing:.04em;">
            USE Sistemas
          </div>
        </div>
        <h1 style="font-size:24px;margin:0 0 16px;color:#0f172a;">Redefinição de senha</h1>
        <p style="font-size:15px;line-height:1.7;margin:0 0 16px;">
          Recebemos uma solicitação para redefinir a sua senha de acesso ao sistema de implantação.
        </p>
        <p style="font-size:15px;line-height:1.7;margin:0 0 24px;">
          Este link expira em <strong>${payload.expiresInMinutes} minutos</strong>.
        </p>
        <p style="margin:0 0 28px;">
          <a href="${payload.resetUrl}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:600;">
            Redefinir senha
          </a>
        </p>
        <p style="font-size:13px;line-height:1.7;color:#475569;word-break:break-all;margin:0 0 12px;">
          Se o botão não funcionar, copie e cole este link no navegador:<br />
          <a href="${payload.resetUrl}" style="color:#0891b2;">${payload.resetUrl}</a>
        </p>
        <p style="font-size:13px;line-height:1.7;color:#64748b;margin:0;">
          Se você não solicitou essa alteração, ignore esta mensagem.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to: payload.to,
    subject,
    text,
    html,
  });
};
