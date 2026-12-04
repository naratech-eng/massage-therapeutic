import { NextResponse } from 'next/server';
import { verifyAdminSession, createAdminSessionToken, validateAdminCredentials } from '@/lib/auth';
import { db } from '@/lib/storage';
import { processEmailOutbox } from '@/lib/email';

export async function POST(request: Request) {
  try {
    const { action } = Object.fromEntries(new URL(request.url).searchParams);

    if (action === 'login') {
      const { username, password } = await request.json();
      if (validateAdminCredentials(username, password)) {
        const token = await createAdminSessionToken(username);
        const response = NextResponse.json({ ok: true, role: 'admin' });
        response.cookies.set('mohani_admin_session', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 60 * 60 * 12, // 12 hours
          path: '/',
        });
        return response;
      }
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    if (action === 'logout') {
      const response = NextResponse.json({ ok: true });
      response.cookies.delete('mohani_admin_session');
      return response;
    }

    // Default action: require auth for booking management
    const isAuthed = await verifyAdminSession();
    if (!isAuthed) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { subAction, bookingId, expectedVersion, customEmail, reason } = await request.json();

    if (subAction === 'approve') {
      if (!bookingId || typeof expectedVersion !== 'number' || !customEmail?.subject || !customEmail?.bodyText) {
        return NextResponse.json({ error: 'Missing required approval parameters.' }, { status: 400 });
      }

      const result = await db.approveBooking(bookingId, expectedVersion, customEmail);
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 409 });
      }

      // Attempt immediate delivery of the confirmation email; the outbox
      // remains authoritative if SMTP fails (EventBridge retries it).
      let emailResult = null;
      try {
        emailResult = await processEmailOutbox();
      } catch {
        emailResult = { error: 'Immediate send failed; queued for retry.' };
      }

      return NextResponse.json({ ok: true, booking: result.booking, email: emailResult });
    }

    if (subAction === 'decline') {
      if (!bookingId || typeof expectedVersion !== 'number') {
        return NextResponse.json({ error: 'Missing booking ID or version.' }, { status: 400 });
      }

      const result = await db.declineBooking(bookingId, expectedVersion, reason);
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: 409 });
      }

      let emailResult = null;
      try {
        emailResult = await processEmailOutbox();
      } catch {
        emailResult = { error: 'Immediate send failed; queued for retry.' };
      }

      return NextResponse.json({ ok: true, email: emailResult });
    }

    return NextResponse.json({ error: 'Unknown subAction.' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Server error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const isAuthed = await verifyAdminSession();
  if (!isAuthed) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const bookings = await db.getBookings();
  const outbox = await db.getOutboxEmails();
  const blocks = await db.getBlocks();

  return NextResponse.json({
    bookings,
    outbox,
    blocks,
  });
}
