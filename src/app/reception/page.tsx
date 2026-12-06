"use client";

import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { ArrowRight, Loader2, LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { ReceptionDashboard } from "@/components/ReceptionDashboard";
import { ReceptionLoginForm } from "@/components/ReceptionLoginForm";
import { subscribeReceptionBookings } from "@/lib/firebase/bookings";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { Booking } from "@/types/booking";

export default function ReceptionPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [bookingsState, setBookingsState] = useState<{
    uid: string | null;
    items: Booking[];
    error: string | null;
  }>({
    uid: null,
    items: [],
    error: null,
  });

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const activeUid = user.uid;

    const unsub = subscribeReceptionBookings(
      (items) => {
        setBookingsState({ uid: activeUid, items, error: null });
      },
      () => {
        setBookingsState({
          uid: activeUid,
          items: [],
          error:
            "تعذر تحميل بيانات الحجوزات. تأكد من صلاحيات الحساب واتصال الإنترنت.",
        });
      }
    );

    return () => unsub();
  }, [user]);

  const bookings = user && bookingsState.uid === user.uid ? bookingsState.items : [];
  const bookingsLoading = Boolean(user && bookingsState.uid !== user.uid);
  const bookingsError =
    user && bookingsState.uid === user.uid ? bookingsState.error : null;

  const handleSignOut = async () => {
    const auth = getFirebaseAuth();
    await signOut(auth);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header
        subtitle="بوابة الاستقبال"
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>صفحة حجز المرضى</span>
            </Link>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>خروج ({user.email})</span>
              </button>
            )}
          </div>
        }
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {authLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#2E7D6B]" />
            <span>جاري التحقق من جلسة الموظف...</span>
          </div>
        ) : user ? (
          <ReceptionDashboard
            bookings={bookings}
            isLoading={bookingsLoading}
            loadError={bookingsError}
          />
        ) : (
          <ReceptionLoginForm />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        مركز الشفاء الطبي — بورسعيد، حي الشرق (نظام الاستقبال المحمي)
      </footer>
    </div>
  );
}
