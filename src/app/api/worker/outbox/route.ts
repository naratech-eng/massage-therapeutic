import { NextResponse } from 'next/server';
import { processEmailOutbox } from '@/lib/email';

/**
 * Email outbox worker endpoint.
 * Triggered on a schedule (EventBridge/cron) to process queued emails.
 * Protected by WORKER_SECRET so only the scheduler can invoke it.
 */
export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization');
  const secret = process.env.WORKER_SECRET;

  if (!secret) {
    return NextResponse.json({ error: 'Worker not configured.' }, { status: 503 });
  }
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const result = await processEmailOutbox();
    return NextResponse.json({ ok: true, ...result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Worker failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
