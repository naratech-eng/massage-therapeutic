export interface BookingRecord {
  id: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: 30 | 45 | 60 | 120;
  quotedPriceCad: number;
  scheduledStart: string; // ISO 8601 UTC string
  scheduledEnd: string;   // ISO 8601 UTC string
  torontoDate: string;    // YYYY-MM-DD
  torontoTime: string;    // HH:MM
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  contactPreference: 'email' | 'phone';
  clientNotes?: string;
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled';
  version: number;
  createdAt: string;
  updatedAt: string;
  adminNotes?: string;
}

export interface EmailOutboxRecord {
  id: string;
  bookingId: string;
  type: 'request_acknowledgement' | 'admin_confirmation' | 'decline_notification' | 'admin_notification';
  recipientEmail: string;
  recipientName: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  status: 'queued' | 'sending' | 'sent_to_smtp' | 'retry_scheduled' | 'failed';
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: string;
  leaseExpiresAt?: string;
  lastError?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleBlockRecord {
  id: string;
  start: string; // ISO string
  end: string;   // ISO string
  reason: string;
  createdAt: string;
}
