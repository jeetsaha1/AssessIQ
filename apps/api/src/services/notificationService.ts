import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface NotificationResult {
  delivered: boolean;
  provider: 'smtp' | 'twilio' | 'console-dev';
  target: string;
}

export async function sendEmailNotification(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<NotificationResult> {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    console.info(`[AssessIQ Email Dev Fallback] To: ${params.to} | Subject: ${params.subject} | ${params.text}`);
    return { delivered: false, provider: 'console-dev', target: params.to };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });

  return { delivered: true, provider: 'smtp', target: params.to };
}

export async function sendSmsNotification(params: {
  to: string;
  body: string;
}): Promise<NotificationResult> {
  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM_NUMBER) {
    console.info(`[AssessIQ SMS Dev Fallback] To: ${params.to} | Body: ${params.body}`);
    return { delivered: false, provider: 'console-dev', target: params.to };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`;
  const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const form = new URLSearchParams({
    To: params.to,
    From: env.TWILIO_FROM_NUMBER,
    Body: params.body,
  });

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Twilio SMS failed (${resp.status}): ${errText}`);
  }

  return { delivered: true, provider: 'twilio', target: params.to };
}
