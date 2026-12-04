'use client';

import React, { useState, useEffect } from 'react';
import { BookingRecord, EmailOutboxRecord } from '@/lib/types';
import { CLINIC_INFO } from '@/lib/services';
import ThemeToggle from '@/components/ThemeToggle';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Mail,
  AlertTriangle,
  RefreshCw,
  LogOut,
  Send,
  Lock,
} from 'lucide-react';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [outbox, setOutbox] = useState<EmailOutboxRecord[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Approval / Email Composer Modal State
  const [activeModalBooking, setActiveModalBooking] = useState<BookingRecord | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoadingData(true);
    try {
      const res = await fetch('/api/admin/bookings');
      if (res.status === 401) {
        setIsAuthenticated(false);
        setIsLoadingData(false);
        return;
      }
      const data = await res.json();
      setBookings(data.bookings || []);
      setOutbox(data.outbox || []);
      setIsAuthenticated(true);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
      const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/bookings?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed.');
      }
      setIsAuthenticated(true);
      fetchDashboardData();
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Invalid credentials.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/bookings?action=logout', { method: 'POST' });
    setIsAuthenticated(false);
  };

  const openApproveModal = (b: BookingRecord) => {
    setActiveModalBooking(b);
    setApprovalError(null);

    // Seed default confirmation email template
    setEmailSubject(`Appointment Confirmed — ${CLINIC_INFO.name}`);
    setEmailBody(
      `Dear ${b.clientName},\n\n` +
      `We are pleased to confirm your appointment at ${CLINIC_INFO.name}.\n\n` +
      `CONFIRMED DETAILS:\n` +
      `Service: ${b.serviceName} (${b.durationMinutes} minutes)\n` +
      `Date: ${b.torontoDate}\n` +
      `Time: ${b.torontoTime} (Toronto Time)\n` +
      `Location: ${CLINIC_INFO.address}, ${CLINIC_INFO.city}, ${CLINIC_INFO.province} ${CLINIC_INFO.postalCode}\n` +
      `Estimated Rate: $${b.quotedPriceCad} CAD\n\n` +
      `Arrival Instructions:\n` +
      `Please arrive 5 minutes before your scheduled start time. If you need to reschedule or cancel, please provide at least 24 hours notice by calling us at ${CLINIC_INFO.phone}.\n\n` +
      `Warm regards,\n${CLINIC_INFO.practitioner}\n${CLINIC_INFO.name}`
    );
  };

  const handleConfirmApproval = async () => {
    if (!activeModalBooking) return;
    setIsSubmittingApproval(true);
    setApprovalError(null);

    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subAction: 'approve',
          bookingId: activeModalBooking.id,
          expectedVersion: activeModalBooking.version,
          customEmail: {
            subject: emailSubject,
            bodyText: emailBody,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to approve booking.');
      }

      setActiveModalBooking(null);
      fetchDashboardData();
    } catch (err: unknown) {
      setApprovalError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  const handleDecline = async (b: BookingRecord) => {
    const reason = window.prompt(`Decline request from ${b.clientName}? Optional note for customer:`);
    if (reason === null) return; // cancelled prompt

    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subAction: 'decline',
          bookingId: b.id,
          expectedVersion: b.version,
          reason,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to decline request.');
      }

      fetchDashboardData();
    } catch {
      alert('Error updating booking.');
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-stone-100 dark:bg-stone-900 flex items-center justify-center p-4">
        <div className="text-sm text-stone-500 dark:text-stone-400 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-800 dark:text-emerald-400" />
          Checking session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-stone-100 dark:bg-stone-900 flex flex-col items-center justify-center p-4">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>

        <div className="bg-white dark:bg-stone-800 rounded-2xl border border-stone-200 dark:border-stone-700 p-8 max-w-md w-full shadow-md">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/60 rounded-full flex items-center justify-center text-emerald-800 dark:text-emerald-400 mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-stone-900 dark:text-white">Staff Portal Login</h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">{CLINIC_INFO.name}</p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs rounded-lg">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 rounded-lg px-3.5 py-2.5 text-sm font-medium focus:ring-2 focus:ring-emerald-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-medium py-2.5 rounded-lg transition text-sm mt-2 shadow-xs"
            >
              Sign In to Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');

  return (
    <div className="min-h-screen bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-100 font-sans">
      {/* Top Bar */}
      <header className="bg-emerald-950 dark:bg-stone-950 text-white px-6 py-3.5 flex justify-between items-center border-b border-emerald-900/40 dark:border-stone-800 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="font-serif font-bold text-lg tracking-wide text-amber-200">Mohani Clinic</span>
          <span className="text-xs bg-emerald-900 dark:bg-emerald-950 text-emerald-200 px-2.5 py-0.5 rounded-full font-medium border border-emerald-700/50">
            Staff Dashboard
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <ThemeToggle />
          <button
            onClick={fetchDashboardData}
            disabled={isLoadingData}
            className="flex items-center gap-1.5 hover:text-amber-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-stone-300 hover:text-white transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* SECTION 1: PENDING REQUESTS */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              Pending Appointment Requests ({pendingBookings.length})
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Requests require staff approval before capacity is reserved.
            </span>
          </div>

          {pendingBookings.length === 0 ? (
            <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              No pending requests awaiting approval. All caught up!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pendingBookings.map((b) => (
                <div
                  key={b.id}
                  className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 p-5 shadow-xs hover:border-amber-400 transition flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800">
                        {b.durationMinutes} mins · ${b.quotedPriceCad} CAD
                      </span>
                      <span className="text-[11px] text-stone-400">v{b.version}</span>
                    </div>

                    <div>
                      <h3 className="font-semibold text-stone-900 dark:text-white text-base">{b.clientName}</h3>
                      <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">{b.serviceName}</p>
                    </div>

                    <div className="bg-stone-50 dark:bg-stone-900/70 p-2.5 rounded-lg border border-stone-200 dark:border-stone-700 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 text-stone-700 dark:text-stone-300">
                        <Calendar className="w-3.5 h-3.5 text-stone-400" />
                        <strong>{b.torontoDate}</strong> at <strong>{b.torontoTime}</strong>
                      </div>
                      <div className="text-stone-600 dark:text-stone-400">
                        Phone: <a href={`tel:${b.clientPhone}`} className="underline">{b.clientPhone}</a>
                      </div>
                      <div className="text-stone-600 dark:text-stone-400 truncate">
                        Email: <a href={`mailto:${b.clientEmail}`} className="underline">{b.clientEmail}</a>
                      </div>
                    </div>

                    {b.clientNotes && (
                      <p className="text-xs text-stone-600 dark:text-stone-300 bg-amber-50/50 dark:bg-amber-950/20 p-2 rounded border border-amber-100 dark:border-amber-900">
                        <strong>Note:</strong> {b.clientNotes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-4 border-t border-stone-100 dark:border-stone-700 mt-4">
                    <button
                      onClick={() => openApproveModal(b)}
                      className="flex-1 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-medium py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve & Send
                    </button>
                    <button
                      onClick={() => handleDecline(b)}
                      className="bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 text-stone-700 dark:text-stone-200 py-2 px-3 rounded-lg text-xs transition flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 2: CONFIRMED APPOINTMENTS */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              Confirmed Schedule ({confirmedBookings.length})
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Includes guaranteed 30-minute buffer after each appointment.
            </span>
          </div>

          {confirmedBookings.length === 0 ? (
            <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 p-6 text-center text-sm text-stone-500 dark:text-stone-400">
              No confirmed appointments currently booked.
            </div>
          ) : (
            <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Therapy Service</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-700">
                    {confirmedBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50/60 dark:hover:bg-stone-700/50">
                        <td className="py-3 px-4 font-semibold text-stone-900 dark:text-white">
                          {b.torontoDate} @ {b.torontoTime}
                        </td>
                        <td className="py-3 px-4 font-medium">{b.clientName}</td>
                        <td className="py-3 px-4 text-emerald-800 dark:text-emerald-400">{b.serviceName}</td>
                        <td className="py-3 px-4">{b.durationMinutes} mins</td>
                        <td className="py-3 px-4 text-stone-600 dark:text-stone-300">
                          {b.clientPhone} · {b.clientEmail}
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-full font-medium">
                            Confirmed
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 3: EMAIL OUTBOX */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-stone-900 dark:text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-stone-700 dark:text-stone-300" />
              Email Outbox & Delivery Status ({outbox.length})
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Decoupled queue ensuring email delays never lose bookings.
            </span>
          </div>

          <div className="bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Queue Status</th>
                    <th className="py-3 px-4">Attempts</th>
                    <th className="py-3 px-4">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-700">
                  {outbox.map((mail) => (
                    <tr key={mail.id} className="hover:bg-stone-50/60 dark:hover:bg-stone-700/50">
                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] text-stone-500 dark:text-stone-400">{mail.type}</span>
                      </td>
                      <td className="py-3 px-4 font-medium">{mail.recipientEmail}</td>
                      <td className="py-3 px-4 text-stone-700 dark:text-stone-300 max-w-xs truncate">{mail.subject}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-medium ${
                            mail.status === 'sent_to_smtp'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                              : mail.status === 'queued'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                              : 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800'
                          }`}
                        >
                          {mail.status === 'sent_to_smtp'
                            ? 'Sent'
                            : mail.status === 'queued'
                            ? 'Queued'
                            : mail.status === 'sending'
                            ? 'Sending'
                            : mail.status === 'retry_scheduled'
                            ? 'Retrying'
                            : mail.status === 'failed'
                            ? 'Failed'
                            : mail.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">{mail.attempts} / {mail.maxAttempts}</td>
                      <td className="py-3 px-4 text-stone-400">
                        {new Date(mail.createdAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* APPROVE & EMAIL COMPOSER MODAL */}
      {activeModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-800 rounded-2xl max-w-2xl w-full border border-stone-200 dark:border-stone-700 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-emerald-950 dark:bg-stone-950 text-white p-5 flex justify-between items-center border-b border-emerald-900/50">
              <div>
                <h3 className="font-bold text-base">Approve Appointment & Compose Email</h3>
                <p className="text-xs text-emerald-200 dark:text-emerald-300 mt-0.5">
                  Confirming {activeModalBooking.clientName} ({activeModalBooking.serviceName})
                </p>
              </div>
              <button
                onClick={() => setActiveModalBooking(null)}
                className="text-stone-300 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {approvalError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 rounded-lg flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                  <span>{approvalError}</span>
                </div>
              )}

              {/* Protected Authoritative Facts */}
              <div className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl p-3.5 space-y-1">
                <p className="font-semibold text-stone-900 dark:text-white">Protected Appointment Summary (Non-editable):</p>
                <p className="text-stone-600 dark:text-stone-300">
                  Recipient: <strong>{activeModalBooking.clientEmail}</strong> ({activeModalBooking.clientName})
                </p>
                <p className="text-stone-600 dark:text-stone-300">
                  Reserved Time: <strong>{activeModalBooking.torontoDate} at {activeModalBooking.torontoTime}</strong> (30-min buffer will be reserved immediately after)
                </p>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">Email Subject Line</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-stone-900 dark:text-stone-100 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Message Body (Customize instructions or personalized notes)
                </label>
                <textarea
                  rows={8}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-stone-900 dark:text-stone-100 rounded-lg p-3 text-xs font-mono focus:ring-2 focus:ring-emerald-700 focus:outline-none leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-700 flex justify-end gap-3 text-xs">
              <button
                onClick={() => setActiveModalBooking(null)}
                className="px-4 py-2 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmApproval}
                disabled={isSubmittingApproval}
                className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white rounded-lg font-medium transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {isSubmittingApproval ? 'Allocating & Sending...' : 'Confirm Appointment & Queue Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
