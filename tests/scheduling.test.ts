import { describe, it, expect } from 'vitest';
import {
  isClinicDay,
  isWithinClinicHours,
  hasConflictWithBooking,
  canScheduleAppointment,
  getAvailableSlotsForDay,
  ValidDuration,
} from '../src/lib/scheduling';

describe('Scheduling Engine (Single Practitioner Authority)', () => {
  // A Wednesday (Nov 18, 2026)
  const wednesday = new Date(2026, 10, 18);
  // A Sunday (Nov 15, 2026)
  const sunday = new Date(2026, 10, 15);

  it('correctly identifies clinic days (Monday-Friday)', () => {
    expect(isClinicDay(wednesday)).toBe(true);
    expect(isClinicDay(sunday)).toBe(false);
  });

  it('enforces 9:00 AM start and 5:00 PM treatment end for all durations', () => {
    const testCases: { hour: number; min: number; duration: ValidDuration; expected: boolean }[] = [
      // 30 min duration
      { hour: 9, min: 0, duration: 30, expected: true },
      { hour: 8, min: 45, duration: 30, expected: false },
      { hour: 16, min: 30, duration: 30, expected: true }, // ends at 17:00
      { hour: 16, min: 45, duration: 30, expected: false }, // ends at 17:15

      // 45 min duration
      { hour: 9, min: 0, duration: 45, expected: true },
      { hour: 16, min: 15, duration: 45, expected: true }, // ends at 17:00
      { hour: 16, min: 30, duration: 45, expected: false }, // ends at 17:15

      // 60 min duration
      { hour: 9, min: 0, duration: 60, expected: true },
      { hour: 16, min: 0, duration: 60, expected: true }, // ends at 17:00
      { hour: 16, min: 15, duration: 60, expected: false }, // ends at 17:15

      // 120 min duration
      { hour: 9, min: 0, duration: 120, expected: true },
      { hour: 15, min: 0, duration: 120, expected: true }, // ends at 17:00
      { hour: 15, min: 15, duration: 120, expected: false }, // ends at 17:15
    ];

    for (const tc of testCases) {
      const d = new Date(wednesday);
      d.setHours(tc.hour, tc.min, 0, 0);
      expect(isWithinClinicHours(d, tc.duration)).toBe(tc.expected);
    }
  });

  it('enforces the mandatory 30-minute buffer between appointments', () => {
    // Existing appointment: 10:00 AM - 11:00 AM (60 min)
    const existing = {
      start: new Date(2026, 10, 18, 10, 0, 0, 0),
      end: new Date(2026, 10, 18, 11, 0, 0, 0),
    };

    // Candidate 1: 11:00 AM (Ends right as existing ends -> Conflict because no 30m buffer)
    const cand1 = new Date(2026, 10, 18, 11, 0, 0, 0);
    expect(hasConflictWithBooking(cand1, 30, existing)).toBe(true);

    // Candidate 2: 11:15 AM (Only 15m buffer -> Conflict)
    const cand2 = new Date(2026, 10, 18, 11, 15, 0, 0);
    expect(hasConflictWithBooking(cand2, 30, existing)).toBe(true);

    // Candidate 3: 11:30 AM (Exactly 30m buffer -> Safe)
    const cand3 = new Date(2026, 10, 18, 11, 30, 0, 0);
    expect(hasConflictWithBooking(cand3, 30, existing)).toBe(false);

    // Candidate 4: Prior appointment ending at 9:30 AM (starts 9:00 AM, 30 min duration -> buffer ends at 10:00 -> Safe)
    const cand4 = new Date(2026, 10, 18, 9, 0, 0, 0);
    expect(hasConflictWithBooking(cand4, 30, existing)).toBe(false);

    // Candidate 5: Prior appointment ending at 9:45 AM (starts 9:00 AM, 45 min duration -> buffer ends at 10:15 -> Conflict)
    const cand5 = new Date(2026, 10, 18, 9, 0, 0, 0);
    expect(hasConflictWithBooking(cand5, 45, existing)).toBe(true);
  });

  it('correctly detects conflicts with scheduled clinic blocks (e.g. lunch break)', () => {
    const lunchBlock = {
      start: new Date(2026, 10, 18, 12, 0, 0, 0),
      end: new Date(2026, 10, 18, 13, 0, 0, 0),
    };

    // Request overlapping 12:30
    const req = new Date(2026, 10, 18, 12, 30, 0, 0);
    const res = canScheduleAppointment(req, 45, [], [lunchBlock]);
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('clinic break or closure');
  });

  it('calculates available slots for an entire day taking existing bookings and buffers into account', () => {
    // Existing: 10:00 - 11:00 AM
    const existing = [
      {
        start: new Date(2026, 10, 18, 10, 0, 0, 0),
        end: new Date(2026, 10, 18, 11, 0, 0, 0),
      },
    ];

    const slots60 = getAvailableSlotsForDay(wednesday, 60, existing);
    
    // Earliest slot should be 9:00 AM (ends at 10:00, with 30m buffer needed before existing 10:00? Wait: 9:00+60m ends at 10:00, buffer reaches 10:30, so 9:00 conflicts with 10:00!)
    // Let's verify:
    // Slot ending at 10:00 + 30m buffer = 10:30 > 10:00 -> CONFLICT!
    // Therefore 9:00 AM for 60m cannot be booked!
    const has9am60m = slots60.some(s => s.getHours() === 9 && s.getMinutes() === 0);
    expect(has9am60m).toBe(false);

    // But a 30m slot at 9:00 AM (ends at 9:30 + 30m buffer = 10:00) IS safe!
    const slots30 = getAvailableSlotsForDay(wednesday, 30, existing);
    const has9am30m = slots30.some(s => s.getHours() === 9 && s.getMinutes() === 0);
    expect(has9am30m).toBe(true);

    // After 11:00 AM existing booking, next slot must be at or after 11:30 AM
    const has11amSlot = slots30.some(s => s.getHours() === 11 && s.getMinutes() === 0);
    const has1115Slot = slots30.some(s => s.getHours() === 11 && s.getMinutes() === 15);
    const has1130Slot = slots30.some(s => s.getHours() === 11 && s.getMinutes() === 30);
    expect(has11amSlot).toBe(false);
    expect(has1115Slot).toBe(false);
    expect(has1130Slot).toBe(true);
  });
});
