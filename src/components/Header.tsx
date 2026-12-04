import Link from 'next/link';
import Image from 'next/image';
import { CLINIC_INFO } from '@/lib/services';
import ThemeToggle from '@/components/ThemeToggle';
import { Phone, MapPin, Clock, Calendar } from 'lucide-react';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur border-b border-stone-200 dark:border-stone-800 transition-colors">
      {/* Top Info Bar */}
      <div className="bg-emerald-950 dark:bg-stone-950 text-stone-200 text-xs py-2 px-4 border-b border-emerald-900/50 dark:border-stone-800">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              {CLINIC_INFO.address}, {CLINIC_INFO.city}, {CLINIC_INFO.province}
            </span>
            <span className="hidden sm:flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-300" />
              {CLINIC_INFO.hours}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a href={`tel:${CLINIC_INFO.phone}`} className="flex items-center gap-1.5 hover:text-white transition">
              <Phone className="w-3.5 h-3.5 text-amber-300" />
              {CLINIC_INFO.phone}
            </a>
            <Link href="/admin" className="text-stone-400 hover:text-stone-200 transition">
              Staff Portal
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-2">
          <div className="relative w-48 sm:w-64 h-12 dark:brightness-110">
            <Image
              src="/logo.svg"
              alt={CLINIC_INFO.name}
              fill
              className="object-contain object-left"
              priority
            />
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-700 dark:text-stone-300">
          <Link href="/#services" className="hover:text-emerald-800 dark:hover:text-emerald-400 transition">
            Therapies & Pricing
          </Link>
          <Link href="/#practitioner" className="hover:text-emerald-800 dark:hover:text-emerald-400 transition">
            About & Practitioner
          </Link>
          <Link href="/#clinic" className="hover:text-emerald-800 dark:hover:text-emerald-400 transition">
            The Clinic
          </Link>
          <Link href="/privacy" className="hover:text-emerald-800 dark:hover:text-emerald-400 transition">
            Privacy & Policies
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/#book"
            className="inline-flex items-center gap-2 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-medium px-4 py-2 rounded-lg text-sm shadow-xs transition"
          >
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Request</span> Appointment
          </Link>
        </div>
      </div>
    </header>
  );
}
