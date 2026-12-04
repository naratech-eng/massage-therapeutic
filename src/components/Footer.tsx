import Link from 'next/link';
import { CLINIC_INFO } from '@/lib/services';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300 border-t border-stone-800 text-sm">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Col 1 */}
        <div className="md:col-span-1">
          <h3 className="text-white text-base font-semibold mb-3">{CLINIC_INFO.name}</h3>
          <p className="text-stone-400 text-xs leading-relaxed mb-4">
            Dedicated to gentle, personalized osteopathy and therapeutic massage in a serene, respectful environment in Guelph.
          </p>
          <div className="text-xs text-amber-200/80 font-medium">
            Seen. Heard. Cared for.
          </div>
        </div>

        {/* Col 2 */}
        <div>
          <h4 className="text-white font-medium mb-3">Quick Navigation</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/#services" className="hover:text-white transition">
                Services & Fees
              </Link>
            </li>
            <li>
              <Link href="/#practitioner" className="hover:text-white transition">
                Our Practitioner
              </Link>
            </li>
            <li>
              <Link href="/#clinic" className="hover:text-white transition">
                Clinic Space & Photos
              </Link>
            </li>
            <li>
              <Link href="/#book" className="hover:text-white transition">
                Request an Appointment
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 3 */}
        <div>
          <h4 className="text-white font-medium mb-3">Clinic Contact</h4>
          <ul className="space-y-2 text-xs text-stone-300">
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                {CLINIC_INFO.address}
                <br />
                {CLINIC_INFO.city}, {CLINIC_INFO.province} {CLINIC_INFO.postalCode}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <a href={`tel:${CLINIC_INFO.phone}`} className="hover:text-white transition">
                {CLINIC_INFO.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
              <a href={`mailto:${CLINIC_INFO.email}`} className="hover:text-white transition">
                {CLINIC_INFO.email}
              </a>
            </li>
          </ul>
        </div>

        {/* Col 4 */}
        <div>
          <h4 className="text-white font-medium mb-3">Policies & Booking Notice</h4>
          <p className="text-xs text-stone-400 leading-relaxed mb-3">
            Online submissions are requests only and are subject to practitioner review. You will receive an immediate pending acknowledgement followed by an approved confirmation.
          </p>
          <div className="flex flex-col gap-1.5 text-xs text-emerald-400">
            <Link href="/privacy" className="hover:underline flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Privacy & 24h Cancellation Policy
            </Link>
            <Link href="/admin" className="text-stone-500 hover:text-stone-300 transition">
              Staff Portal Login
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-stone-800 text-center py-4 text-xs text-stone-500 px-4">
        &copy; {new Date().getFullYear()} {CLINIC_INFO.name}. All rights reserved.
      </div>
    </footer>
  );
}
