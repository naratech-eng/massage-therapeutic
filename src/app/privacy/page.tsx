import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { CLINIC_INFO } from '@/lib/services';
import { ShieldCheck, Calendar, Clock, Lock, FileText, CheckCircle2 } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex flex-col font-sans text-stone-800 dark:text-stone-100 transition-colors">
      <Header />

      <main className="flex-grow py-12 px-4 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-8 sm:p-12 shadow-xs space-y-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-400 tracking-wider uppercase mb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              Practice Transparency
            </div>
            <h1 className="text-3xl font-serif font-bold text-stone-900 dark:text-white">
              Clinic Policies & Privacy Notice
            </h1>
            <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
              Effective Date: December 2026 · {CLINIC_INFO.name}
            </p>
          </div>

          {/* Section 1: 24-Hour Cancellation Policy */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-6 space-y-3">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              1. 24-Hour Cancellation & Rescheduling Policy
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
              We understand that unforeseen events and illness can arise. Because time is reserved exclusively for one client with dedicated sanitization and preparation buffers, we kindly ask for at least <strong>24 hours advance notice</strong> if you need to reschedule or cancel your visit.
            </p>
            <ul className="list-disc pl-5 text-sm text-stone-600 dark:text-stone-300 space-y-1.5">
              <li>
                <strong>Notice window:</strong> Please phone or email the clinic at least 24 hours prior to your scheduled treatment time.
              </li>
              <li>
                <strong>Emergency & illness:</strong> If you are experiencing fever, contagious symptoms, or an acute emergency, please contact us promptly. For the safety of everyone, visits will be rescheduled without penalty.
              </li>
              <li>
                <strong>No automatic fees:</strong> Online requests do not process payment deposits or automatic card charges. We rely on mutual communication and respect for reserved time.
              </li>
            </ul>
          </div>

          {/* Section 2: Online Reservation Request Process */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-6 space-y-3">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              2. Appointment Request & Approval Process
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
              Submitting an appointment request online creates a <em>pending reservation</em>. It does <strong>not</strong> guarantee an appointment until reviewed and confirmed by our practitioner.
            </p>
            <div className="bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl p-4 text-xs text-stone-700 dark:text-stone-300 space-y-2">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Step 1:</strong> You submit preferred service, duration (30/45/60/120 min), date, and time.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Step 2:</strong> You receive an immediate acknowledgement email confirming your request is in review.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Step 3:</strong> Once verified, clinic staff send an official confirmation email. Only then is your time slot finalized.
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Privacy & Data Minimization */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-6 space-y-3">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              3. Privacy & Personal Information Handling
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
              In accordance with Ontario privacy principles and the Information and Privacy Commissioner of Ontario (IPC) guidance for health communication:
            </p>
            <ul className="list-disc pl-5 text-sm text-stone-600 dark:text-stone-300 space-y-1.5">
              <li>
                <strong>Data minimization:</strong> We collect only the contact information strictly required to coordinate your visit (name, phone number, email address, and scheduling preferences).
              </li>
              <li>
                <strong>No clinical records online:</strong> We do not store confidential medical history, diagnostic charts, or patient intake questionnaires on this public website.
              </li>
              <li>
                <strong>Email communications:</strong> Email is used solely for transactional appointment administration (acknowledgement and confirmation notices). We advise clients not to transmit sensitive medical or health details via regular unencrypted email.
              </li>
              <li>
                <strong>Staff confidentiality:</strong> Client contact information is accessible strictly to authorized clinic staff for scheduling and care coordination.
              </li>
            </ul>
          </div>

          {/* Section 4: Contact & Access */}
          <div className="border-t border-stone-100 dark:border-stone-800 pt-6 space-y-3">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              4. Questions, Updates & Privacy Inquiries
            </h2>
            <p className="text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
              If you have questions regarding our scheduling policies or wish to update or review your contact information on file, please reach out directly:
            </p>
            <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-stone-700 dark:text-stone-300">
              <p className="font-semibold text-emerald-950 dark:text-emerald-200">{CLINIC_INFO.name}</p>
              <p>Address: {CLINIC_INFO.address}, {CLINIC_INFO.city}, {CLINIC_INFO.province} {CLINIC_INFO.postalCode}</p>
              <p>Telephone: {CLINIC_INFO.phone}</p>
              <p>Email: {CLINIC_INFO.email}</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
