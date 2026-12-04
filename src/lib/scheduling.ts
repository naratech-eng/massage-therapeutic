import { CLINIC_INFO } from './services';

export interface TimeInterval {
  start: Date; // treatment start
  end: Date;   // treatment end (start + duration)
}

export interface ConfirmedBookingInterval extends TimeInterval {
  id: string;
  status: 'confirmed';
}

export interface BlockedInterval extends TimeInterval {
  id: string;
  reason?: string;
}

export type ValidDuration = 30 | 45 | 60 | 120;

const CLINIC_START_HOUR = 9;  // 9:00 AM
const CLINIC_START_MINUTE = 0;
const CLINIC_END_HOUR = 17;   // 5:00 PM (treatment must end by 5:00 PM)
const CLINIC_END_MINUTE = 0;
const BUFFER_MINUTES = CLINIC_INFO.bufferMinutes; // 30 minutes

/**
 * Validates if an appointment duration is supported.
 */
export function isValidDuration(duration: number): duration is ValidDuration {
  return CLINIC_INFO.durations.includes(duration as ValidDuration);
}

/**
 * Checks if a date falls on a valid clinic working day (Monday - Friday).
 * 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday
 */
export function isClinicDay(date: Date): boolean {
  const day = date.getDay();
  return day >= 1 && day <= 5;
}

/**
 * Checks if treatment fits within clinic hours:
 * - Starts at or after 9:00 AM
 * - Ends at or before 5:00 PM (17:00)
 */
export function isWithinClinicHours(start: Date, durationMinutes: number): boolean {
  const treatmentEnd = new Date(start.getTime() + durationMinutes * 60000);
  
  const clinicStart = new Date(start);
  clinicStart.setHours(CLINIC_START_HOUR, CLINIC_START_MINUTE, 0, 0);

  const clinicEnd = new Date(start);
  clinicEnd.setHours(CLINIC_END_HOUR, CLINIC_END_MINUTE, 0, 0);

  return start >= clinicStart && treatmentEnd <= clinicEnd;
}

/**
 * Checks if a proposed treatment interval conflicts with an existing confirmed appointment.
 * Rules:
 * - Minimum 30 minutes buffer must exist between two distinct appointments.
 * - [startA, endA + buffer] overlaps [startB, endB] OR
 * - [startB, endB + buffer] overlaps [startA, endA]
 * Mathematically, for appointment A and B to NOT conflict:
 * endA + buffer <= startB  OR  endB + buffer <= startA.
 */
export function hasConflictWithBooking(
  proposedStart: Date,
  proposedDurationMinutes: number,
  existingBooking: TimeInterval
): boolean {
  const proposedEnd = new Date(proposedStart.getTime() + proposedDurationMinutes * 60000);
  
  const bufferMs = BUFFER_MINUTES * 60000;

  // If proposed is before existing:
  // proposedEnd + bufferMs must be <= existingBooking.start
  const proposedBeforeExistingSafe = proposedEnd.getTime() + bufferMs <= existingBooking.start.getTime();

  // If proposed is after existing:
  // existingBooking.end + bufferMs must be <= proposedStart
  const proposedAfterExistingSafe = existingBooking.end.getTime() + bufferMs <= proposedStart.getTime();

  // If neither is true, there is an overlap/buffer violation
  return !(proposedBeforeExistingSafe || proposedAfterExistingSafe);
}

/**
 * Checks if a proposed treatment interval conflicts with a blocked interval (holiday/break).
 * Blocked intervals don't strictly require a clean-up buffer unless specified,
 * but treatment itself cannot overlap a blocked period.
 */
export function hasConflictWithBlock(
  proposedStart: Date,
  proposedDurationMinutes: number,
  blocked: TimeInterval
): boolean {
  const proposedEnd = new Date(proposedStart.getTime() + proposedDurationMinutes * 60000);
  // Simple interval overlap check: startA < endB && endA > startB
  return proposedStart < blocked.end && proposedEnd > blocked.start;
}

/**
 * Comprehensive check whether a requested appointment time can be approved.
 */
export function canScheduleAppointment(
  proposedStart: Date,
  durationMinutes: ValidDuration,
  existingBookings: TimeInterval[],
  blockedIntervals: TimeInterval[] = []
): { ok: boolean; reason?: string } {
  if (!isClinicDay(proposedStart)) {
    return { ok: false, reason: 'Appointments are available Monday to Friday only.' };
  }

  if (!isWithinClinicHours(proposedStart, durationMinutes)) {
    return { ok: false, reason: 'Treatment must start at or after 9:00 AM and end by 5:00 PM.' };
  }

  for (const block of blockedIntervals) {
    if (hasConflictWithBlock(proposedStart, durationMinutes, block)) {
      return { ok: false, reason: 'Requested time conflicts with a scheduled clinic break or closure.' };
    }
  }

  for (const booking of existingBookings) {
    if (hasConflictWithBooking(proposedStart, durationMinutes, booking)) {
      return {
        ok: false,
        reason: 'Requested time conflicts with an existing appointment or the 30-minute preparation buffer.',
      };
    }
  }

  return { ok: true };
}

/**
 * Generates available start times for a given day and duration (every 15-minute granularity).
 */
export function getAvailableSlotsForDay(
  dayDate: Date,
  durationMinutes: ValidDuration,
  existingBookings: TimeInterval[],
  blockedIntervals: TimeInterval[] = []
): Date[] {
  if (!isClinicDay(dayDate)) {
    return [];
  }

  const slots: Date[] = [];
  const candidate = new Date(dayDate);
  candidate.setHours(CLINIC_START_HOUR, CLINIC_START_MINUTE, 0, 0);

  const dayEnd = new Date(dayDate);
  dayEnd.setHours(CLINIC_END_HOUR, CLINIC_END_MINUTE, 0, 0);

  // Step in 15-minute increments
  while (candidate.getTime() + durationMinutes * 60000 <= dayEnd.getTime()) {
    const check = canScheduleAppointment(candidate, durationMinutes, existingBookings, blockedIntervals);
    if (check.ok) {
      slots.push(new Date(candidate));
    }
    candidate.setMinutes(candidate.getMinutes() + 15);
  }

  return slots;
}
