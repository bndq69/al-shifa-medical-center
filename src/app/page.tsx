"use client";

import { useMemo, useState } from "react";
import { ConfirmationCard } from "@/components/ConfirmationCard";
import { AppMode, Header } from "@/components/Header";
import { PatientBookingFlow } from "@/components/PatientBookingFlow";
import { ReceptionDashboard } from "@/components/ReceptionDashboard";
import { getInitialSampleBookings } from "@/data/mockData";
import { useIsClient } from "@/lib/useIsClient";
import { Booking, BookingStatus } from "@/types/booking";

export default function Home() {
  const isClient = useIsClient();
  const [mode, setMode] = useState<AppMode>("patient");
  const [customBookings, setCustomBookings] = useState<Booking[] | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  const bookings = useMemo(
    () => customBookings ?? (isClient ? getInitialSampleBookings() : []),
    [customBookings, isClient]
  );

  const activeBookingsCount = useMemo(
    () => bookings.filter((b) => b.status !== "ملغي").length,
    [bookings]
  );

  const handleCreateBooking = (newBooking: Booking) => {
    setCustomBookings((prev) => [
      ...(prev ?? getInitialSampleBookings()),
      newBooking,
    ]);
    setConfirmedBooking(newBooking);
  };

  const handleUpdateStatus = (bookingId: string, status: BookingStatus) => {
    setCustomBookings((prev) =>
      (prev ?? getInitialSampleBookings()).map((b) =>
        b.id === bookingId ? { ...b, status } : b
      )
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
        }}
        activeBookingsCount={activeBookingsCount}
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {mode === "patient" ? (
          confirmedBooking ? (
            <ConfirmationCard
              booking={confirmedBooking}
              onBookAnother={() => setConfirmedBooking(null)}
            />
          ) : (
            <PatientBookingFlow
              bookings={bookings}
              onCreateBooking={handleCreateBooking}
            />
          )
        ) : (
          <ReceptionDashboard
            bookings={bookings}
            onUpdateStatus={handleUpdateStatus}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        مركز الشفاء الطبي — بورسعيد، حي الشرق
      </footer>
    </div>
  );
}
