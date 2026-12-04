import Image from 'next/image';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingForm from '@/components/BookingForm';
import { CLINIC_INFO, CLINIC_SERVICES } from '@/lib/services';
import {
  Sparkles,
  ShieldCheck,
  Clock,
  MapPin,
  Calendar,
  Heart,
  ChevronRight,
  UserCheck,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex flex-col font-sans text-stone-800 dark:text-stone-100 transition-colors">
      <Header />

      <main className="flex-grow">
        {/* HERO SECTION */}
        <section className="relative bg-gradient-to-b from-stone-100 to-stone-50 dark:from-stone-900 dark:to-stone-950 border-b border-stone-200 dark:border-stone-800 py-12 md:py-20 px-4">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-emerald-100/80 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Guelph Osteopathy & Therapeutic Wellness
              </div>

              <h1 className="text-3xl sm:text-5xl font-serif font-bold text-stone-900 dark:text-white tracking-tight leading-[1.15]">
                Restore Natural Alignment, Relieve Tension & Find Calm.
              </h1>

              <p className="text-stone-600 dark:text-stone-300 text-base sm:text-lg leading-relaxed max-w-2xl">
                Welcome to <strong>{CLINIC_INFO.name}</strong>. We offer attentive, individual hands-on care led by <strong>{CLINIC_INFO.practitioner}</strong> ({CLINIC_INFO.practitionerTitle}) in a tranquil, respectful setting. Every appointment is personalized to your comfort.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="#book"
                  className="bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-medium px-6 py-3 rounded-xl shadow-xs text-sm transition flex items-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  Request Online Reservation
                </Link>
                <Link
                  href="#services"
                  className="bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 border border-stone-300 dark:border-stone-700 font-medium px-6 py-3 rounded-xl text-sm transition flex items-center gap-2"
                >
                  View Services & Rates
                  <ChevronRight className="w-4 h-4 text-stone-400" />
                </Link>
              </div>

              {/* Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Verified Single Practitioner</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>30-min buffer between clients</span>
                </div>
                <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
                  <Heart className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Calm, private treatment space</span>
                </div>
              </div>
            </div>

            {/* Right Photo */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-2xl overflow-hidden shadow-md border-4 border-white dark:border-stone-800 bg-stone-200 dark:bg-stone-800">
                <Image
                  src="/images/hero-hands.jpg"
                  alt="Therapeutic hands-on treatment at Mohani Osteopathy Clinic"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
              <div className="absolute -bottom-4 -left-4 bg-white/95 dark:bg-stone-900/95 backdrop-blur p-4 rounded-xl border border-stone-200 dark:border-stone-700 shadow-md max-w-xs text-xs">
                <p className="font-semibold text-stone-900 dark:text-white">“Seen. Heard. Cared for.”</p>
                <p className="text-stone-500 dark:text-stone-400 mt-0.5">Hands-on osteopathy and therapeutic massage focused on recovery and balance.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SERVICES SECTION */}
        <section id="services" className="py-16 px-4 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-widest mb-2">
              Holistic Therapies & Care
            </h2>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-4">
              Carefully Tailored for Your Well-being
            </h3>
            <p className="text-stone-600 dark:text-stone-400 text-sm leading-relaxed">
              Every service is available in 30, 45, 60, or 120-minute sessions to match your schedule and therapeutic needs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CLINIC_SERVICES.map((service) => (
              <div
                key={service.id}
                className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200 dark:border-stone-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-xs transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h4 className="text-base font-semibold text-stone-900 dark:text-white">{service.name}</h4>
                    {service.popular && (
                      <span className="bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 text-xs leading-relaxed mb-4">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="border-t border-stone-100 dark:border-stone-800 pt-3">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-2">
                    Provisional Rates (CAD)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                    <div className="bg-stone-50 dark:bg-stone-800 p-1.5 rounded-lg border border-stone-200 dark:border-stone-700">
                      <span className="block text-[10px] text-stone-400 dark:text-stone-500">30m</span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200">${service.pricing[30]}</span>
                    </div>
                    <div className="bg-stone-50 dark:bg-stone-800 p-1.5 rounded-lg border border-stone-200 dark:border-stone-700">
                      <span className="block text-[10px] text-stone-400 dark:text-stone-500">45m</span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200">${service.pricing[45]}</span>
                    </div>
                    <div className="bg-emerald-50/70 dark:bg-emerald-950/50 p-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                      <span className="block text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">60m</span>
                      <span className="font-bold text-emerald-950 dark:text-emerald-100">${service.pricing[60]}</span>
                    </div>
                    <div className="bg-stone-50 dark:bg-stone-800 p-1.5 rounded-lg border border-stone-200 dark:border-stone-700">
                      <span className="block text-[10px] text-stone-400 dark:text-stone-500">120m</span>
                      <span className="font-semibold text-stone-800 dark:text-stone-200">${service.pricing[120]}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-stone-500 dark:text-stone-400 mt-8">
            *All rates are provisional starting estimates in Canadian dollars. Treatment plans and final pricing are confirmed upon practitioner approval.
          </p>
        </section>

        {/* PRACTITIONER & ABOUT SECTION */}
        <section id="practitioner" className="bg-stone-100 dark:bg-stone-900 py-16 px-4 border-y border-stone-200 dark:border-stone-800">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-5 relative">
              <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden shadow border-4 border-white dark:border-stone-800 bg-stone-300 dark:bg-stone-800">
                <Image
                  src="/images/therapy-back.jpg"
                  alt="Therapeutic session at Mohani Clinic"
                  fill
                  className="object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-400 tracking-wider uppercase">
                <UserCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                Dedicated Care Provider
              </div>

              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white">
                Meet {CLINIC_INFO.practitioner}
              </h2>
              <p className="text-stone-500 dark:text-stone-400 text-xs font-medium uppercase tracking-wider">
                {CLINIC_INFO.practitionerTitle} · {CLINIC_INFO.city}, Ontario
              </p>

              <div className="space-y-3 text-stone-600 dark:text-stone-300 text-sm leading-relaxed">
                <p>
                  <strong>{CLINIC_INFO.practitioner}</strong> is an osteopathy therapist providing patient-centered therapeutic care at {CLINIC_INFO.name} in Guelph. His clinical philosophy centers on attentive listening, understanding individual lifestyle needs, and fostering physical harmony.
                </p>
                <p>
                  Rather than rushed visits, every session is structured with a 30-minute interval between appointments, ensuring a peaceful, unhurried space dedicated solely to your health and recovery.
                </p>
              </div>

              <div className="p-4 bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 text-xs space-y-2 text-stone-700 dark:text-stone-300">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Clinic Address:</strong> {CLINIC_INFO.address}, {CLINIC_INFO.city}, {CLINIC_INFO.province} {CLINIC_INFO.postalCode}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>
                    <strong>Hours:</strong> {CLINIC_INFO.hours} (America/Toronto)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CLINIC GALLERY SECTION */}
        <section id="clinic" className="py-16 px-4 max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-widest mb-2">
              Our Facility
            </h2>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-3">
              A Peaceful, Professional Atmosphere
            </h3>
            <p className="text-stone-600 dark:text-stone-400 text-sm">
              Take a look inside our clean, fully equipped treatment space located in Guelph.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-xs relative aspect-[4/3] bg-stone-100 dark:bg-stone-800">
              <Image
                src="/images/clinic-room.jpg"
                alt="Clinic Treatment Room"
                fill
                className="object-cover hover:scale-105 transition duration-500"
              />
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-xs relative aspect-[4/3] bg-stone-100 dark:bg-stone-800">
              <Image
                src="/images/tools.jpg"
                alt="Therapeutic Tools and Equipment"
                fill
                className="object-cover hover:scale-105 transition duration-500"
              />
            </div>
            <div className="rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-xs relative aspect-[4/3] bg-stone-100 dark:bg-stone-800">
              <Image
                src="/images/therapy-mobility.jpg"
                alt="Gentle mobility and stretch therapy"
                fill
                className="object-cover hover:scale-105 transition duration-500"
              />
            </div>
          </div>
        </section>

        {/* BOOKING SECTION */}
        <section id="book" className="py-16 px-4 bg-stone-100 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800">
          <div className="max-w-4xl mx-auto">
            <BookingForm />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
