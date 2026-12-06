"use client";

import Link from "next/link";
import { useState } from "react";
import { ConfirmationCard } from "@/components/ConfirmationCard";
import { Header } from "@/components/Header";
import { PatientBookingFlow } from "@/components/PatientBookingFlow";
import { Booking } from "@/types/booking";

export default function Home() {
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {confirmedBooking ? (
          <ConfirmationCard
            booking={confirmedBooking}
            onBookAnother={() => setConfirmedBooking(null)}
          />
        ) : (
          <PatientBookingFlow onBookingCreated={setConfirmedBooking} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4">
          <span>مركز الشفاء الطبي — بورسعيد، حي الشرق</span>
          <Link
            href="/reception"
            className="text-slate-500 underline-offset-4 transition-colors hover:text-[#2E7D6B] hover:underline"
          >
            بوابة الاستقبال
          </Link>
        </div>
      </footer>
    </div>
  );
}
