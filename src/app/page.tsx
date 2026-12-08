"use client";

import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import { ConfirmationCard } from "@/components/ConfirmationCard";
import { Header } from "@/components/Header";
import { PatientBookingFlow } from "@/components/PatientBookingFlow";
import { CLINIC_LOCATION } from "@/data/clinicData";
import { buildWhatsAppInquiryUrl } from "@/lib/bookingUtils";
import { Booking } from "@/types/booking";

export default function Home() {
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-3 py-5 sm:px-6 sm:py-7">
        {confirmedBooking ? (
          <ConfirmationCard
            booking={confirmedBooking}
            onBookAnother={() => setConfirmedBooking(null)}
          />
        ) : (
          <PatientBookingFlow onBookingCreated={setConfirmedBooking} />
        )}

        <section
          aria-label="معلومات وتواصل المركز"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                تحتاج مساعدة أو تعديل موعد؟
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                للاستفسار أو لتعديل/إلغاء موعد محجوز تواصل معنا عبر واتساب (مع إرسال كود الحجز) — الدفع نقدي عند الحضور.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={CLINIC_LOCATION.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2E7D6B]" />
                <span>الموقع على الخريطة</span>
              </a>

              <a
                href={buildWhatsAppInquiryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#E8F5F1] px-3.5 py-2 text-xs font-semibold text-[#2E7D6B] transition-colors hover:bg-[#2E7D6B]/15"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>تواصل عبر واتساب</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4">
          <span>مركز الشفاء الطبي — {CLINIC_LOCATION.cityAr}</span>
          <Link
            href="/reception"
            className="text-slate-500 underline-offset-4 transition-colors hover:text-[#2E7D6B] hover:underline"
          >
            دخول موظفي الاستقبال
          </Link>
        </div>
      </footer>
    </div>
  );
}
