import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../src/lib/storage';

describe('Booking & Concurrency Workflow', () => {
  beforeEach(() => {
    db._reset();
  });

  it('creates a pending request and atomically queues a pending acknowledgement email', async () => {
    const { booking, acknowledgementEmail } = await db.createBookingRequest({
      serviceId: 'osteopathy',
      serviceName: 'Osteopathy Assessment & Therapy',
      durationMinutes: 60,
      quotedPriceCad: 135,
      scheduledStart: '2026-11-18T14:00:00.000Z',
      scheduledEnd: '2026-11-18T15:00:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '10:00',
      clientName: 'Jane Doe',
      clientEmail: 'jane@example.com',
      clientPhone: '519-555-0199',
      contactPreference: 'email',
    });

    expect(booking.id).toBeDefined();
    expect(booking.status).toBe('pending');
    expect(booking.version).toBe(1);

    expect(acknowledgementEmail.type).toBe('request_acknowledgement');
    expect(acknowledgementEmail.status).toBe('queued');
    expect(acknowledgementEmail.bodyText).toContain('NOT yet confirmed');
    expect(acknowledgementEmail.recipientEmail).toBe('jane@example.com');
  });

  it('prevents double-booking when two requests target the same slot', async () => {
    // Client A requests Nov 18 at 10:00 AM (ends 11:00 AM)
    const { booking: reqA } = await db.createBookingRequest({
      serviceId: 'osteopathy',
      serviceName: 'Osteopathy Assessment & Therapy',
      durationMinutes: 60,
      quotedPriceCad: 135,
      scheduledStart: '2026-11-18T15:00:00.000Z',
      scheduledEnd: '2026-11-18T16:00:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '10:00',
      clientName: 'Client A',
      clientEmail: 'a@example.com',
      clientPhone: '519-555-0101',
      contactPreference: 'email',
    });

    // Client B requests an overlapping time: 10:30 AM (ends 11:30 AM)
    const { booking: reqB } = await db.createBookingRequest({
      serviceId: 'hot-stone',
      serviceName: 'Hot Stone Therapy',
      durationMinutes: 60,
      quotedPriceCad: 125,
      scheduledStart: '2026-11-18T15:30:00.000Z',
      scheduledEnd: '2026-11-18T16:30:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '10:30',
      clientName: 'Client B',
      clientEmail: 'b@example.com',
      clientPhone: '519-555-0102',
      contactPreference: 'email',
    });

    // Staff approves Client A first
    const approveA = await db.approveBooking(reqA.id, 1, {
      subject: 'Confirmed: Your Osteopathy Session',
      bodyText: 'We look forward to seeing you at 10:00 AM.',
    });

    expect(approveA.ok).toBe(true);
    expect(approveA.booking?.status).toBe('confirmed');

    // Now, attempting to approve Client B MUST fail with a conflict!
    const approveB = await db.approveBooking(reqB.id, 1, {
      subject: 'Confirmed',
      bodyText: 'Looking forward to it.',
    });

    expect(approveB.ok).toBe(false);
    expect(approveB.error).toContain('Approval conflict');
  });

  it('rejects stale version approvals (optimistic concurrency)', async () => {
    const { booking } = await db.createBookingRequest({
      serviceId: 'osteopathy',
      serviceName: 'Osteopathy',
      durationMinutes: 30,
      quotedPriceCad: 75,
      scheduledStart: '2026-11-18T14:00:00.000Z',
      scheduledEnd: '2026-11-18T14:30:00.000Z',
      torontoDate: '2026-11-18',
      torontoTime: '09:00',
      clientName: 'Test',
      clientEmail: 't@example.com',
      clientPhone: '519-555-0103',
      contactPreference: 'phone',
    });

    // Stale version (expected 2, but actual is 1)
    const res = await db.approveBooking(booking.id, 2, {
      subject: 'Test',
      bodyText: 'Body',
    });

    expect(res.ok).toBe(false);
    expect(res.error).toContain('Concurrency conflict');
  });
});
