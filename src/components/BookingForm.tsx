'use client';

import React, { useState, useEffect } from 'react';
import { CLINIC_SERVICES, CLINIC_INFO, ServiceDefinition } from '@/lib/services';
import { ValidDuration } from '@/lib/scheduling';
import { Calendar, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function BookingForm() {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(CLINIC_SERVICES[0].id);
  const [selectedDuration, setSelectedDuration] = useState<ValidDuration>(60);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [availableSlots, setAvailableSlots] = useState<{ time: string; iso: string }[]>([]);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Client Details
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [contactPreference, setContactPreference] = useState<'email' | 'phone'>('email');
  const [clientNotes, setClientNotes] = useState('');
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedService = CLINIC_SERVICES.find((s) => s.id === selectedServiceId) as ServiceDefinition;
  const currentPrice = selectedService?.pricing[selectedDuration] ?? 0;

  // Initialize with tomorrow's date (or next Monday if weekend)
  useEffect(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 0 || d.getDay() === 6) {
      d.setDate(d.getDate() + 1);
    }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setSelectedDate(`${yyyy}-${mm}-${dd}`);
  }, []);

  // Fetch available slots whenever date or duration changes
  useEffect(() => {
    if (!selectedDate || !selectedDuration) return;

    let cancelled = false;
    setIsLoadingSlots(true);
    setAvailableSlots([]);
    setSelectedTime('');

    fetch(`/api/availability?date=${selectedDate}&duration=${selectedDuration}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          if (data.slots) {
            setAvailableSlots(data.slots);
          }
          setIsLoadingSlots(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, selectedDuration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedTime) {
      setErrorMessage('Please select an available appointment time.');
      return;
    }

    if (!acceptedPolicy) {
      setErrorMessage('Please acknowledge the booking and cancellation policy.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch('/api/bookings/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: selectedServiceId,
          durationMinutes: selectedDuration,
          date: selectedDate,
          time: selectedTime,
          clientName,
          clientEmail,
          clientPhone,
          contactPreference,
          clientNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit booking request.');
      }

      setSubmitSuccess(
        `Thank you, ${clientName}! Your appointment request for ${selectedDate} at ${selectedTime} has been received. ` +
        `We have sent an immediate acknowledgement to ${clientEmail}. Please note: this appointment is pending practitioner review. ` +
        `You will receive an official confirmation email as soon as your booking is approved.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess) {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-8 max-w-2xl mx-auto text-center">
        <CheckCircle2 className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
        <h3 className="text-2xl font-semibold text-emerald-950 dark:text-emerald-100 mb-3">Appointment Request Received</h3>
        <p className="text-stone-700 dark:text-stone-300 leading-relaxed text-sm mb-6">{submitSuccess}</p>
        <div className="bg-white dark:bg-stone-900 p-4 rounded-xl border border-emerald-100 dark:border-emerald-800 text-xs text-stone-600 dark:text-stone-300 max-w-md mx-auto mb-6">
          <p className="font-semibold text-stone-900 dark:text-white mb-1">Need to modify or have urgent questions?</p>
          <p>
            Please call our clinic directly at{' '}
            <a href={`tel:${CLINIC_INFO.phone}`} className="text-emerald-700 dark:text-emerald-400 font-medium underline">
              {CLINIC_INFO.phone}
            </a>
            .
          </p>
        </div>
        <button
          onClick={() => {
            setSubmitSuccess(null);
            setSelectedTime('');
          }}
          className="bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-medium text-sm px-6 py-2.5 rounded-lg transition"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-stone-900 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-800 p-6 sm:p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h3 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-white mb-2">
          Request an Appointment
        </h3>
        <p className="text-stone-600 dark:text-stone-400 text-sm">
          Select your desired therapy, duration, and preferred weekday time. All online requests are reviewed and confirmed by our practitioner.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl flex items-start gap-3 text-red-800 dark:text-red-200 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Step 1: Therapy Selection */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-2">
          1. Select Therapy Service
        </label>
        <select
          value={selectedServiceId}
          onChange={(e) => setSelectedServiceId(e.target.value)}
          className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
        >
          {CLINIC_SERVICES.map((s) => (
            <option key={s.id} value={s.id} className="bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100">
              {s.name}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">{selectedService?.shortDescription}</p>
      </div>

      {/* Step 2: Duration & Fee */}
      <div className="mb-6">
        <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-2">
          2. Treatment Duration & Provisional Fee
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CLINIC_INFO.durations.map((dur) => (
            <button
              key={dur}
              type="button"
              onClick={() => setSelectedDuration(dur)}
              className={`py-3 px-4 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                selectedDuration === dur
                  ? 'border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-100 font-semibold ring-2 ring-emerald-800/20'
                  : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600 text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-800'
              }`}
            >
              <span className="text-sm font-medium">{dur === 120 ? '2 Hours' : `${dur} Mins`}</span>
              <span className="text-xs text-emerald-800 dark:text-emerald-400 font-bold mt-1">
                ${selectedService?.pricing[dur]} CAD
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone-400 dark:text-stone-500">
          *All service fees are provisional estimates subject to confirmation upon booking approval.
        </p>
      </div>

      {/* Step 3: Preferred Date & Available Slot */}
      <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-2">
            3. Select Date (Mon – Fri)
          </label>
          <div className="relative">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-2">
            4. Available Start Time
          </label>
          {isLoadingSlots ? (
            <div className="h-10 border border-stone-200 dark:border-stone-700 rounded-lg flex items-center justify-center text-xs text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-800">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700 dark:text-emerald-400 mr-2" />
              Checking availability...
            </div>
          ) : availableSlots.length === 0 ? (
            <div className="h-10 border border-dashed border-stone-300 dark:border-stone-700 rounded-lg flex items-center justify-center text-xs text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-800">
              No available slots for this date/duration.
            </div>
          ) : (
            <select
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
            >
              <option value="">Select a time slot</option>
              {availableSlots.map((s) => (
                <option key={s.time} value={s.time} className="bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100">
                  {s.time} (Toronto Time)
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Step 4: Contact Information */}
      <div className="mb-6 border-t border-stone-100 dark:border-stone-800 pt-6">
        <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-3">
          5. Contact Details
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-stone-600 dark:text-stone-400 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Sarah Jenkins"
              className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-600 dark:text-stone-400 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="sarah@example.com"
              className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs text-stone-600 dark:text-stone-400 mb-1">Telephone Number *</label>
            <input
              type="tel"
              required
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              placeholder="519-555-0199"
              className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-600 dark:text-stone-400 mb-1">Preferred Communication</label>
            <div className="flex items-center gap-4 h-9">
              <label className="flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="radio"
                  name="pref"
                  checked={contactPreference === 'email'}
                  onChange={() => setContactPreference('email')}
                  className="text-emerald-700 focus:ring-emerald-700"
                />
                Email
              </label>
              <label className="flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="radio"
                  name="pref"
                  checked={contactPreference === 'phone'}
                  onChange={() => setContactPreference('phone')}
                  className="text-emerald-700 focus:ring-emerald-700"
                />
                Phone / Text
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-stone-600 dark:text-stone-400 mb-1">
            Notes or Areas of Focus (Optional)
          </label>
          <textarea
            rows={2}
            value={clientNotes}
            onChange={(e) => setClientNotes(e.target.value)}
            placeholder="Let us know if you have specific preferences or notes regarding your visit."
            className="w-full bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Policy Agreement */}
      <div className="mb-6 p-4 bg-stone-50 dark:bg-stone-800/80 rounded-xl border border-stone-200 dark:border-stone-700">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            required
            checked={acceptedPolicy}
            onChange={(e) => setAcceptedPolicy(e.target.checked)}
            className="mt-0.5 rounded text-emerald-800 focus:ring-emerald-800"
          />
          <span className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            I understand that submitting this request does not guarantee an appointment until reviewed and confirmed by clinic staff. I acknowledge the clinic’s <strong>24-hour cancellation policy</strong> and consent to receive administrative appointment notifications via email.
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-3 rounded-xl shadow-xs transition flex items-center justify-center gap-2 text-sm"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Sending Request...
          </>
        ) : (
          <>
            <Calendar className="w-4 h-4" />
            Submit Appointment Request (${currentPrice} CAD)
          </>
        )}
      </button>
    </form>
  );
}
