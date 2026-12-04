import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../src/lib/storage';
import { processEmailOutbox, setMockTransport } from '../src/lib/email';

describe('Decoupled Email Outbox & Failure Resilience', () => {
  beforeEach(() => {
    db._reset();
    setMockTransport(true);
  });

  it('processes queued emails successfully with mock transport', async () => {
    await db.createBookingRequest({
      serviceId: 'osteopathy',
      serviceName: 'Osteopathy',
      durationMinutes: 60,
      quotedPriceCad: 135,
      scheduledStart: '2026-11-18T14:00:00.000Z',
      scheduledEnd: '2026-11-18T15:00:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '10:00',
      clientName: 'Alice',
      clientEmail: 'alice@example.com',
      clientPhone: '519-555-0104',
      contactPreference: 'email',
    });

    const initialOutbox = await db.getOutboxEmails();
    expect(initialOutbox.length).toBe(1);
    expect(initialOutbox[0].status).toBe('queued');

    const result = await processEmailOutbox();
    expect(result.processed).toBe(1);
    expect(result.sent).toBe(1);

    const updatedOutbox = await db.getOutboxEmails();
    expect(updatedOutbox[0].status).toBe('sent_to_smtp');
    expect(updatedOutbox[0].sentAt).toBeDefined();
  });

  it('preserves confirmed booking status even if email fails', async () => {
    const { booking } = await db.createBookingRequest({
      serviceId: 'osteopathy',
      serviceName: 'Osteopathy',
      durationMinutes: 60,
      quotedPriceCad: 135,
      scheduledStart: '2026-11-18T14:00:00.000Z',
      scheduledEnd: '2026-11-18T15:00:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '10:00',
      clientName: 'Bob',
      clientEmail: 'bob@example.com',
      clientPhone: '519-555-0105',
      contactPreference: 'email',
    });

    const approval = await db.approveBooking(booking.id, 1, {
      subject: 'Confirmed',
      bodyText: 'Body text',
    });

    expect(approval.ok).toBe(true);
    expect(approval.booking?.status).toBe('confirmed');

    // Simulate an email worker failure on the confirmation email
    const outbox = await db.getOutboxEmails();
    const confMail = outbox.find((o) => o.type === 'admin_confirmation');
    expect(confMail).toBeDefined();

    await db.updateOutboxStatus(confMail!.id, 'failed', 'Connection timeout to SMTP server');

    // Check that booking capacity is STILL confirmed!
    const reloadedBooking = await db.getBooking(booking.id);
    expect(reloadedBooking?.status).toBe('confirmed');
  });
});
