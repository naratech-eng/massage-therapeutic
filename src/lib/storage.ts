import { BookingRecord, EmailOutboxRecord, ScheduleBlockRecord } from './types';
import { canScheduleAppointment, ValidDuration } from './scheduling';
import { CLINIC_INFO } from './services';

// In-memory persistent data storage for local/hybrid runtime and test execution
// On AWS production, this interface maps directly to DynamoDB tables.
class MemoryStorage {
  private bookings: Map<string, BookingRecord> = new Map();
  private outbox: Map<string, EmailOutboxRecord> = new Map();
  private blocks: Map<string, ScheduleBlockRecord> = new Map();

  async createBookingRequest(
    data: Omit<BookingRecord, 'id' | 'status' | 'version' | 'createdAt' | 'updatedAt'>
  ): Promise<{ booking: BookingRecord; acknowledgementEmail: EmailOutboxRecord }> {
    const id = 'bk_' + Math.random().toString(36).substring(2, 10);
    const now = new Date().toISOString();

    const booking: BookingRecord = {
      ...data,
      id,
      status: 'pending',
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.bookings.set(id, booking);

    // Atomically enqueue patient pending request acknowledgement
    const emailId = 'out_' + Math.random().toString(36).substring(2, 10);
    const acknowledgementEmail: EmailOutboxRecord = {
      id: emailId,
      bookingId: id,
      type: 'request_acknowledgement',
      recipientEmail: booking.clientEmail,
      recipientName: booking.clientName,
      subject: `Appointment Request Received — ${CLINIC_INFO.name}`,
      bodyText: `Dear ${booking.clientName},\n\nThank you for requesting an appointment at ${CLINIC_INFO.name}.\n\n` +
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

    // Admin notification email
    const adminNotifId = 'out_' + Math.random().toString(36).substring(2, 10);
    const adminNotification: EmailOutboxRecord = {
      id: adminNotifId,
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
    this.outbox.set(adminNotifId, adminNotification);

    this.outbox.set(emailId, acknowledgementEmail);

    return { booking, acknowledgementEmail };
  }

  async getBookings(): Promise<BookingRecord[]> {
    return Array.from(this.bookings.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getBooking(id: string): Promise<BookingRecord | null> {
    return this.bookings.get(id) || null;
  }

  async getConfirmedBookings(): Promise<BookingRecord[]> {
    return Array.from(this.bookings.values()).filter((b) => b.status === 'confirmed');
  }

  async getBlocks(): Promise<ScheduleBlockRecord[]> {
    return Array.from(this.blocks.values());
  }

  async addBlock(start: Date, end: Date, reason: string): Promise<ScheduleBlockRecord> {
    const id = 'blk_' + Math.random().toString(36).substring(2, 10);
    const block: ScheduleBlockRecord = {
      id,
      start: start.toISOString(),
      end: end.toISOString(),
      reason,
      createdAt: new Date().toISOString(),
    };
    this.blocks.set(id, block);
    return block;
  }

  /**
   * Authoritative Atomic Approval:
   * 1. Checks if the booking is currently pending.
   * 2. Checks if requested time overlaps any existing confirmed bookings (or 30m buffer).
   * 3. Transitions status to 'confirmed' and increments version.
   * 4. Enqueues the admin's customized confirmation email.
   */
  async approveBooking(
    bookingId: string,
    expectedVersion: number,
    customEmail: {
      subject: string;
      bodyText: string;
      adminNotes?: string;
    }
  ): Promise<{ ok: boolean; booking?: BookingRecord; email?: EmailOutboxRecord; error?: string }> {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      return { ok: false, error: 'Booking not found.' };
    }

    if (booking.version !== expectedVersion) {
      return { ok: false, error: 'Concurrency conflict: this booking was modified by another action.' };
    }

    if (booking.status !== 'pending') {
      return { ok: false, error: `Cannot approve booking with status: ${booking.status}` };
    }

    // Evaluate overlap with confirmed bookings
    const confirmed = await this.getConfirmedBookings();
    const blocks = await this.getBlocks();

    const check = canScheduleAppointment(
      new Date(booking.scheduledStart),
      booking.durationMinutes as ValidDuration,
      confirmed.map((c) => ({ start: new Date(c.scheduledStart), end: new Date(c.scheduledEnd) })),
      blocks.map((b) => ({ start: new Date(b.start), end: new Date(b.end) }))
    );

    if (!check.ok) {
      return { ok: false, error: `Approval conflict: ${check.reason}` };
    }

    const now = new Date().toISOString();
    booking.status = 'confirmed';
    booking.version += 1;
    booking.adminNotes = customEmail.adminNotes || booking.adminNotes;
    booking.updatedAt = now;
    this.bookings.set(bookingId, booking);

    // Queue confirmation email
    const emailId = 'out_' + Math.random().toString(36).substring(2, 10);
    const confirmationEmail: EmailOutboxRecord = {
      id: emailId,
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

    this.outbox.set(emailId, confirmationEmail);

    return { ok: true, booking, email: confirmationEmail };
  }

  async declineBooking(
    bookingId: string,
    expectedVersion: number,
    reason?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const booking = this.bookings.get(bookingId);
    if (!booking) return { ok: false, error: 'Booking not found.' };
    if (booking.version !== expectedVersion) return { ok: false, error: 'Concurrency conflict.' };

    const now = new Date().toISOString();
    booking.status = 'declined';
    booking.version += 1;
    booking.adminNotes = reason || booking.adminNotes;
    booking.updatedAt = now;

    // Queue polite decline email
    const emailId = 'out_' + Math.random().toString(36).substring(2, 10);
    const declineEmail: EmailOutboxRecord = {
      id: emailId,
      bookingId: booking.id,
      type: 'decline_notification',
      recipientEmail: booking.clientEmail,
      recipientName: booking.clientName,
      subject: `Update regarding your appointment request — ${CLINIC_INFO.name}`,
      bodyText: `Dear ${booking.clientName},\n\nThank you for your interest in ${CLINIC_INFO.name}.\n\n` +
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

    this.outbox.set(emailId, declineEmail);

    return { ok: true };
  }

  async getOutboxEmails(): Promise<EmailOutboxRecord[]> {
    return Array.from(this.outbox.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async updateOutboxStatus(
    id: string,
    status: EmailOutboxRecord['status'],
    lastError?: string
  ): Promise<void> {
    const email = this.outbox.get(id);
    if (email) {
      email.status = status;
      email.updatedAt = new Date().toISOString();
      if (status === 'sent_to_smtp') {
        email.sentAt = new Date().toISOString();
      }
      if (lastError) {
        email.lastError = lastError;
      }
    }
  }

  // Clear helper for unit tests
  _reset() {
    this.bookings.clear();
    this.outbox.clear();
    this.blocks.clear();
  }
}

import { DynamoStorage } from './dynamo';

// Use DynamoDB in production (or when explicitly configured); in-memory store otherwise.
const useDynamo =
  process.env.USE_DYNAMODB === 'true' ||
  (process.env.NODE_ENV === 'production' && !!process.env.DYNAMODB_TABLE_NAME);

interface StorageLike {
  createBookingRequest: MemoryStorage['createBookingRequest'];
  getBookings: MemoryStorage['getBookings'];
  getBooking: MemoryStorage['getBooking'];
  getConfirmedBookings: MemoryStorage['getConfirmedBookings'];
  getBlocks: MemoryStorage['getBlocks'];
  addBlock: MemoryStorage['addBlock'];
  approveBooking: MemoryStorage['approveBooking'];
  declineBooking: MemoryStorage['declineBooking'];
  getOutboxEmails: MemoryStorage['getOutboxEmails'];
  updateOutboxStatus: MemoryStorage['updateOutboxStatus'];
}

const dynamo = new DynamoStorage();
const memory = new MemoryStorage();

export const db: StorageLike & { _reset?: () => void } = useDynamo
  ? (dynamo as unknown as StorageLike)
  : memory;

// Test-only access to the memory store reset hook.
export const _memoryStore = memory;
