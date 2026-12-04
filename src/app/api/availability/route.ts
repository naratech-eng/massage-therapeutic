import { NextResponse } from 'next/server';
import { getAvailableSlotsForDay, ValidDuration } from '@/lib/scheduling';
import { db } from '@/lib/storage';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date'); // YYYY-MM-DD
    const durationStr = searchParams.get('duration'); // 30, 45, 60, 120

    if (!dateStr || !durationStr) {
      return NextResponse.json({ error: 'Missing date or duration parameters.' }, { status: 400 });
    }

    const duration = parseInt(durationStr, 10) as ValidDuration;
    if (![30, 45, 60, 120].includes(duration)) {
      return NextResponse.json({ error: 'Invalid duration.' }, { status: 400 });
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) {
      return NextResponse.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, { status: 400 });
    }

    const targetDate = new Date(year, month - 1, day);

    const confirmed = await db.getConfirmedBookings();
    const blocks = await db.getBlocks();

    const existingIntervals = confirmed.map((c) => ({
      start: new Date(c.scheduledStart),
      end: new Date(c.scheduledEnd),
    }));

    const blockIntervals = blocks.map((b) => ({
      start: new Date(b.start),
      end: new Date(b.end),
    }));

    const slots = getAvailableSlotsForDay(targetDate, duration, existingIntervals, blockIntervals);

    const formattedSlots = slots.map((s) => {
      const hours = s.getHours().toString().padStart(2, '0');
      const mins = s.getMinutes().toString().padStart(2, '0');
      return {
        time: `${hours}:${mins}`,
        iso: s.toISOString(),
      };
    });

    return NextResponse.json({
      date: dateStr,
      durationMinutes: duration,
      slots: formattedSlots,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch slots.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
