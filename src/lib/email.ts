import nodemailer from 'nodemailer';
import { db } from './storage';

// Configured for ordinary Gmail SMTP
// In AWS Amplify / Lambda, these map to AWS Secrets Manager or secure environment variables
const GMAIL_USER = process.env.GMAIL_USER || 'mohaniosteopathy@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || '';

// Configurable mock transport for automated local testing without actual network calls
let mockTransportEnabled = process.env.NODE_ENV !== 'production' && !process.env.GMAIL_APP_PASSWORD;

export function setMockTransport(enabled: boolean) {
  mockTransportEnabled = enabled;
}

export function createMailerTransport() {
  if (mockTransportEnabled) {
    return {
      sendMail: async () => {
        // Return simulated success
        return { messageId: 'mock_' + Math.random().toString(36).substring(2, 9), response: '250 Mock OK' };
      },
    };
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // SSL
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_APP_PASSWORD,
    },
  });
}

/**
 * Worker process that claims queued outbox messages, transmits them via SMTP,
 * and updates their status independently from booking capacity records.
 */
export async function processEmailOutbox(): Promise<{ processed: number; sent: number; failed: number }> {
  const emails = await db.getOutboxEmails();
  const queued = emails.filter((e) => e.status === 'queued' || e.status === 'retry_scheduled');

  let sent = 0;
  let failed = 0;

  const transporter = createMailerTransport();

  for (const item of queued) {
    try {
      await db.updateOutboxStatus(item.id, 'sending');

      await transporter.sendMail({
        from: `"Mohani Osteopathy Wellness Clinic" <${GMAIL_USER}>`,
        to: item.recipientEmail,
        subject: item.subject,
        text: item.bodyText,
      });

      await db.updateOutboxStatus(item.id, 'sent_to_smtp');
      sent++;
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'SMTP delivery failed.';
      failed++;
      const nextAttempt = item.attempts + 1;
      const finalStatus = nextAttempt >= item.maxAttempts ? 'failed' : 'retry_scheduled';
      await db.updateOutboxStatus(item.id, finalStatus, errorMsg);
    }
  }

  return { processed: queued.length, sent, failed };
}
