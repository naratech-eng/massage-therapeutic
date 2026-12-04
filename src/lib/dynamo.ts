import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  ScanCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { BookingRecord, EmailOutboxRecord, ScheduleBlockRecord } from './types';
import { canScheduleAppointment, ValidDuration } from './scheduling';
import { CLINIC_INFO } from './services';

const TABLE_NAME = process.env.DYNAMODB_TABLE_NAME || 'MohaniBookings';

// Amplify SSR compute runs without an IAM execution role, so explicit
// credentials for a least-privilege IAM user are provided via env vars.
// Locally (with `aws configure` profiles) the default credential chain is used.
const dynamoKeyId = process.env.DYNAMO_ACCESS_KEY_ID;
const dynamoSecret = process.env.DYNAMO_SECRET_ACCESS_KEY;

const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({
    region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ca-central-1',
    ...(dynamoKeyId && dynamoSecret
      ? { credentials: { accessKeyId: dynamoKeyId, secretAccessKey: dynamoSecret } }
      : {}),
  })
);

function newId(prefix: string): string {
  return prefix + '_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

/**
 * DynamoDB-backed storage implementing the same interface as the in-memory store.
 * Single-table design:
 *   pk = BOOKING#<id> | EMAIL#<id> | BLOCK#<id>, sk = META
 * On-demand billing — at clinic volume (a few bookings/day) cost is effectively nil.
 * Scans are acceptable here because total item count stays in the hundreds;
 * if volume grows, add a GSI on status.
 */
export class DynamoStorage {
  async createBookingRequest(
    data: Omit<BookingRecord, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'>
  ): Promise<{ booking: BookingRecord; acknowledgementEmail: EmailOutboxRecord }> {
    const id = newId('bk');
    const now = new Date().toISOString();

    const booking: BookingRecord = {
      ...data,
      id,
      status: 'pending',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    const acknowledgementEmail: EmailOutboxRecord = {
      id: newId('out'),
      bookingId: id,
      type: 'request_acknowledgement',
      recipientEmail: booking.clientEmail,
      recipientName: booking.clientName,
      subject: `Appointment Request Received — ${CLINIC_INFO.name}`,
      bodyText:
        `Dear ${booking.clientName},\n\nThank you for requesting an appointment at ${CLINIC_INFO.name}.\n\n` +
        `REQUEST DETAILS:\n` +
        `Service: ${booking.serviceName} (${booking.durationMinutes} mins)\n` +
        `Preferred Time: ${booking.torontoDate} at ${booking.torontoTime} (Toronto Time)\n` +
        `Estimated Fee: $${booking.quotedPriceCad} CAD (Provisional)\n\n` +
        `IMPORTANT NOTICE:\n` +
        `This email confirms that our team has received your request. It is NOT yet confirmed. ` +
        `Our practitioner will review your requested time and you will receive a separate confirmation email once approved.\n\n` +
        `Clinic Location:\n${CLINIC_INFO.address}, ${CLINIC_INFO.city}, ${CLINIC_INFO.province} ${CLINIC_INFO.postalCode}\nPhone: ${CLINIC_INFO.phone}\n\n` +
        `Warm regards,\n${CLINIC_INFO.name}`,
      status: 'queued',
      attempts: 0,
      maxAttempts: 5,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const adminNotification: EmailOutboxRecord = {
      id: newId('out'),
      bookingId: id,
      type: 'admin_notification',
      recipientEmail: CLINIC_INFO.email,
      recipientName: CLINIC_INFO.practitioner,
      subject: `New Booking Request — ${booking.serviceName} on ${booking.torontoDate} at ${booking.torontoTime}`,
      bodyText: `New booking request received.\n\n` +
        `Client: ${booking.clientName}\n` +
        `Service: ${booking.serviceName} (${booking.durationMinutes} mins)\n` +
        `Requested: ${booking.torontoDate} at ${booking.torontoTime}\n` +
        `Contact: ${booking.clientEmail} / ${booking.clientPhone}\n` +
        (booking.clientNotes ? `Notes: ${booking.clientNotes}\n` : '') +
        `\nLog in to the staff portal to approve or decline this request.`,
      status: 'queued',
      attempts: 0,
      maxAttempts: 5,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
    };

    // Atomic write: booking + acknowledgement email together — never one without the other.
    await client.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: TABLE_NAME,
              Item: { pk: `BOOKING#${id}`, sk: 'META', entityType: 'booking', ...booking },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: { pk: `EMAIL#${acknowledgementEmail.id}`, sk: 'META', entityType: 'email', ...acknowledgementEmail },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
          {
            Put: {
              TableName: TABLE_NAME,
              Item: { pk: `EMAIL#${adminNotification.id}`, sk: 'META', entityType: 'email', ...adminNotification },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
        ],
      })
    );

    return { booking, acknowledgementEmail };
  }

  async getBookings(): Promise<BookingRecord[]> {
    const res = await client.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'entityType = :t',
        ExpressionAttributeValues: { ':t': 'booking' },
      })
    );
    const items = (res.Items || []) as (BookingRecord & { entityType: string })[];
    return items
      .map(({ ...b }) => b as BookingRecord)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getBooking(id: string): Promise<BookingRecord | null> {
    const res = await client.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { pk: `BOOKING#${id}`, sk: 'META' } })
    );
    return (res.Item as BookingRecord) || null;
  }

  async getConfirmedBookings(): Promise<BookingRecord[]> {
    const all = await this.getBookings();
    return all.filter((b) => b.status === 'confirmed');
  }

  async getBlocks(): Promise<ScheduleBlockRecord[]> {
    const res = await client.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'entityType = :t',
        ExpressionAttributeValues: { ':t': 'block' },
      })
    );
    return ((res.Items || []) as ScheduleBlockRecord[]);
  }

  async addBlock(start: Date, end: Date, reason: string): Promise<ScheduleBlockRecord> {
    const block: ScheduleBlockRecord = {
      id: newId('blk'),
      start: start.toISOString(),
      end: end.toISOString(),
      reason,
      createdAt: new Date().toISOString(),
    };
    await client.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `BLOCK#${block.id}`, sk: 'META', entityType: 'block', ...block },
      })
    );
    return block;
  }

  async approveBooking(
    bookingId: string,
    expectedVersion: number,
    customEmail: { subject: string; bodyText: string; adminNotes?: string }
  ): Promise<{ ok: boolean; booking?: BookingRecord; email?: EmailOutboxRecord; error?: string }> {
    const booking = await this.getBooking(bookingId);
    if (!booking) return { ok: false, error: 'Booking not found.' };
    if (booking.version !== expectedVersion) {
      return { ok: false, error: 'Concurrency conflict: this booking was modified by another action.' };
    }
    if (booking.status !== 'pending') {
      return { ok: false, error: `Cannot approve booking with status: ${booking.status}` };
    }

    const confirmed = await this.getConfirmedBookings();
    const blocks = await this.getBlocks();
    const check = canScheduleAppointment(
      new Date(booking.scheduledStart),
      booking.durationMinutes as ValidDuration,
      confirmed.map((c) => ({ start: new Date(c.scheduledStart), end: new Date(c.scheduledEnd) })),
      blocks.map((b) => ({ start: new Date(b.start), end: new Date(b.end) }))
    );
    if (!check.ok) return { ok: false, error: `Approval conflict: ${check.reason}` };

    const now = new Date().toISOString();
    const updated: BookingRecord = {
      ...booking,
      status: 'confirmed',
      version: booking.version + 1,
      adminNotes: customEmail.adminNotes || booking.adminNotes,
      updatedAt: now,
    };

    const confirmationEmail: EmailOutboxRecord = {
      id: newId('out'),
      bookingId: booking.id,
      type: 'admin_confirmation',
      recipientEmail: booking.clientEmail,
      recipientName: booking.clientName,
      subject: customEmail.subject,
      bodyText: customEmail.bodyText,
      status: 'queued',
      attempts: 0,
      maxAttempts: 5,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
    };

    try {
      // Atomic: booking transition is conditional on the version we read — if another
      // approval raced us, the transaction fails and nothing is written.
      await client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: TABLE_NAME,
                Item: { pk: `BOOKING#${bookingId}`, sk: 'META', entityType: 'booking', ...updated },
                ConditionExpression: 'version = :expectedVersion AND #st = :pending',
                ExpressionAttributeNames: { '#st': 'status' },
                ExpressionAttributeValues: { ':expectedVersion': expectedVersion, ':pending': 'pending' },
              },
            },
            {
              Put: {
                TableName: TABLE_NAME,
                Item: { pk: `EMAIL#${confirmationEmail.id}`, sk: 'META', entityType: 'email', ...confirmationEmail },
                ConditionExpression: 'attribute_not_exists(pk)',
              },
            },
          ],
        })
      );
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || '';
      if (name.includes('ConditionalCheckFailed') || name.includes('TransactionCanceled')) {
        return { ok: false, error: 'Concurrency conflict: this booking was modified by another action.' };
      }
      throw err;
    }

    return { ok: true, booking: updated, email: confirmationEmail };
  }

  async declineBooking(
    bookingId: string,
    expectedVersion: number,
    reason?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const booking = await this.getBooking(bookingId);
    if (!booking) return { ok: false, error: 'Booking not found.' };
    if (booking.version !== expectedVersion) return { ok: false, error: 'Concurrency conflict.' };

    const now = new Date().toISOString();
    const updated: BookingRecord = {
      ...booking,
      status: 'declined',
      version: booking.version + 1,
      adminNotes: reason || booking.adminNotes,
      updatedAt: now,
    };

    const declineEmail: EmailOutboxRecord = {
      id: newId('out'),
      bookingId: booking.id,
      type: 'decline_notification',
      recipientEmail: booking.clientEmail,
      recipientName: booking.clientName,
      subject: `Update regarding your appointment request — ${CLINIC_INFO.name}`,
      bodyText:
        `Dear ${booking.clientName},\n\nThank you for your interest in ${CLINIC_INFO.name}.\n\n` +
        `Unfortunately, we are unable to accommodate your requested time on ${booking.torontoDate} at ${booking.torontoTime}.\n` +
        (reason ? `Note from practitioner: ${reason}\n\n` : '\n') +
        `Please feel free to submit another request for an alternate date or call us directly at ${CLINIC_INFO.phone} to arrange a suitable time.\n\n` +
        `Warm regards,\n${CLINIC_INFO.name}`,
      status: 'queued',
      attempts: 0,
      maxAttempts: 5,
      nextAttemptAt: now,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await client.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: TABLE_NAME,
                Item: { pk: `BOOKING#${bookingId}`, sk: 'META', entityType: 'booking', ...updated },
                ConditionExpression: 'version = :expectedVersion',
                ExpressionAttributeValues: { ':expectedVersion': expectedVersion },
              },
            },
            {
              Put: {
                TableName: TABLE_NAME,
                Item: { pk: `EMAIL#${declineEmail.id}`, sk: 'META', entityType: 'email', ...declineEmail },
                ConditionExpression: 'attribute_not_exists(pk)',
              },
            },
          ],
        })
      );
    } catch {
      return { ok: false, error: 'Concurrency conflict.' };
    }

    return { ok: true };
  }

  async getOutboxEmails(): Promise<EmailOutboxRecord[]> {
    const res = await client.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: 'entityType = :t',
        ExpressionAttributeValues: { ':t': 'email' },
      })
    );
    return ((res.Items || []) as EmailOutboxRecord[]).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async updateOutboxStatus(
    id: string,
    status: EmailOutboxRecord['status'],
    lastError?: string
  ): Promise<void> {
    const res = await client.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { pk: `EMAIL#${id}`, sk: 'META' } })
    );
    const email = res.Item as EmailOutboxRecord | undefined;
    if (!email) return;

    const now = new Date().toISOString();
    const updated: EmailOutboxRecord = {
      ...email,
      status,
      updatedAt: now,
      attempts: status === 'sending' || status === 'retry_scheduled' || status === 'failed' ? email.attempts + 1 : email.attempts,
      sentAt: status === 'sent_to_smtp' ? now : email.sentAt,
      lastError: lastError || email.lastError,
    };

    await client.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `EMAIL#${id}`, sk: 'META', entityType: 'email', ...updated },
      })
    );
  }
}
