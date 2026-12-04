import { NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { processEmailOutbox } from '@/lib/email';
import { CLINIC_SERVICES } from '@/lib/services';
import { canScheduleAppointment, ValidDuration } from '@/lib/scheduling';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      serviceId,
      durationMinutes,
      date, // YYYY-MM-DD
      time, // HH:MM
      clientName,
      clientEmail,
      clientPhone,
      contactPreference,
      clientNotes,
    } = body;

    // Strict Validation
    if (!serviceId || !durationMinutes || !date || !time || !clientName || !clientEmail || !clientPhone) {
      return NextResponse.json({ error: 'Please fill in all required fields.' }, { status: 400 });
    }

    const service = CLINIC_SERVICES.find((s) => s.id === serviceId);
    if (!service) {
      return NextResponse.json({ error: 'Invalid service selected.' }, { status: 400 });
    }

    const validDuration = parseInt(durationMinutes, 10) as ValidDuration;
    if (![30, 45, 60, 120].includes(validDuration)) {
      return NextResponse.json({ error: 'Invalid appointment duration.' }, { status: 400 });
    }

    const quotedPriceCad = service.pricing[validDuration];
    if (!quotedPriceCad) {
      return NextResponse.json({ error: 'Price not available for selected duration.' }, { status: 400 });
    }

    // Parse Toronto local date and time
    const [year, month, day] = date.split('-').map(Number);
    const [hour, min] = time.split(':').map(Number);
    const scheduledStart = new Date(year, month - 1, day, hour, min, 0, 0);
    const scheduledEnd = new Date(scheduledStart.getTime() + validDuration * 60000);

    // Verify appointment fits within clinic operational hours
    const confirmed = await db.getConfirmedBookings();
    const blocks = await db.getBlocks();

    const check = canScheduleAppointment(
      scheduledStart,
      validDuration,
      confirmed.map((c) => ({ start: new Date(c.scheduledStart), end: new Date(c.scheduledEnd) })),
      blocks.map((b) => ({ start: new Date(b.start), end: new Date(b.end) }))
    );

    if (!check.ok) {
      return NextResponse.json({ error: check.reason || 'Selected time is not available.' }, { status: 400 });
    }

    // Create pending booking and queue acknowledgement email
    const { booking } = await db.createBookingRequest({
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: validDuration,
      quotedPriceCad,
      scheduledStart: scheduledStart.toISOString(),
      scheduledEnd: scheduledEnd.toISOString(),
      torontoDate: date,
      torontoTime: time,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim().toLowerCase(),
      clientPhone: clientPhone.trim(),
      contactPreference: contactPreference === 'phone' ? 'phone' : 'email',
      clientNotes: clientNotes ? clientNotes.trim() : undefined,
    });

    // Attempt immediate delivery of the acknowledgement + admin notification;
    // the outbox remains authoritative and EventBridge retries on failure.
    try {
      await processEmailOutbox();
    } catch {
      // Queued emails will be retried by the scheduled worker.
    }

    return NextResponse.json({
      ok: true,
      bookingId: booking.id,
      status: booking.status,
      message:
        'Your appointment request has been submitted. It is pending staff approval. An acknowledgement email has been sent.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to submit request.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
