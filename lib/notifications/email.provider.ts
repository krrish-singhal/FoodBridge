import { transporter } from '@/lib/email/nodemailer';
import { EmailOptions } from './types';

export async function sendEmail({ to, subject, html }: EmailOptions): Promise<void> {
  if (!process.env.SMTP_HOST) {
    console.warn('SMTP_HOST is not set. Skipping email send to:', to);
    return;
  }
  
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'FoodBridge <noreply@foodbridge.local>',
    to,
    subject,
    html,
  });
}
