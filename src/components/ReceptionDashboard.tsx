"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  Filter,
  MessageCircle,
  Phone,
  User,
  X,
} from "lucide-react";
import { CLINICS, DOCTORS } from "@/data/mockData";
import {
  buildWhatsAppReminderUrl,
  formatDateAr,
  formatTimeSlotAr,
} from "@/lib/bookingUtils";
import { Booking, BookingStatus, ClinicId } from "@/types/booking";

interface ReceptionDashboardProps {
  bookings: Booking[];
  onUpdateStatus: (bookingId: string, status: BookingStatus) => void;
}

const STATUS_BADGES: Record<BookingStatus, string> = {
  "قيد الانتظار": "bg-amber-50 text-amber-700 border-amber-200",
  "مؤكد": "bg-[#E8F5F1] text-[#2E7D6B] border-[#2E7D6B]/30",
  "ملغي": "bg-slate-100 text-slate-500 border-slate-200 line-through",
};

export function ReceptionDashboard({
  bookings,
  onUpdateStatus,
}: ReceptionDashboardProps) {
  const [clinicFilter, setClinicFilter] = useState<ClinicId | "all">("all");
  const [doctorFilter, setDoctorFilter] = useState<string>("all");

  const availableDoctors = useMemo(() => {
    if (clinicFilter === "all") return DOCTORS;
    return DOCTORS.filter((d) => d.clinicId === clinicFilter);
  }, [clinicFilter]);

  const filteredBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        if (clinicFilter !== "all" && b.clinicId !== clinicFilter) return false;
        if (doctorFilter !== "all" && b.doctorId !== doctorFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.dateISO !== b.dateISO) {
          return a.dateISO.localeCompare(b.dateISO);
        }
        return a.timeSlot.localeCompare(b.timeSlot);
      });
  }, [bookings, clinicFilter, doctorFilter]);

  const handleClinicChange = (value: ClinicId | "all") => {
    setClinicFilter(value);
    setDoctorFilter("all");
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              جدول المواعيد اليومي (لوحة الاستقبال)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              مرتبة زمنيًا — إلغاء أي موعد يتيح الوقت للحجز مرة أخرى فورًا
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="filter-clinic"
              className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
            >
              <Filter className="h-3.5 w-3.5 text-[#2E7D6B]" />
              تصفية حسب العيادة
            </label>
            <select
              id="filter-clinic"
              value={clinicFilter}
              onChange={(e) =>
                handleClinicChange(e.target.value as ClinicId | "all")
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2E7D6B] focus:outline-none"
            >
              <option value="all">كل العيادات</option>
              {CLINICS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-doctor"
              className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
            >
              <User className="h-3.5 w-3.5 text-[#2E7D6B]" />
              تصفية حسب الدكتور
            </label>
            <select
              id="filter-doctor"
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-[#2E7D6B] focus:outline-none"
            >
              <option value="all">كل الأطباء</option>
              {availableDoctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameAr}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          لا توجد مواعيد مطابقة للتصفية الحالية.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBookings.map((booking) => {
            const clinic = CLINICS.find((c) => c.id === booking.clinicId);
            const doctor = DOCTORS.find((d) => d.id === booking.doctorId);
            const clinicName = clinic?.nameAr ?? "";
            const doctorName = doctor?.nameAr ?? "";

            const reminderUrl = buildWhatsAppReminderUrl({
              clinicName,
              doctorName,
              dateISO: booking.dateISO,
              timeSlot: booking.timeSlot,
              patientName: booking.patientName,
              patientPhone: booking.phone,
            });

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5F1] px-2.5 py-1 text-xs font-bold text-[#2E7D6B]">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTimeSlotAr(booking.timeSlot)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateAr(booking.dateISO)}
                    </span>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_BADGES[booking.status]
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                      {booking.patientName}
                    </h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {booking.visitType}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 sm:text-sm">
                    <span className="font-semibold text-[#2E7D6B]">
                      {clinicName}
                    </span>{" "}
                    — {doctorName}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    <span dir="ltr">{booking.phone}</span>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {booking.status !== "مؤكد" && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(booking.id, "مؤكد")}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#2E7D6B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#246355]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      تأكيد
                    </button>
                  )}

                  {booking.status !== "ملغي" && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(booking.id, "ملغي")}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <X className="h-3.5 w-3.5" />
                      إلغاء
                    </button>
                  )}

                  {booking.status !== "ملغي" && (
                    <a
                      href={reminderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-[#2E7D6B]/30 bg-[#E8F5F1] px-3 py-1.5 text-xs font-semibold text-[#2E7D6B] transition-colors hover:bg-[#2E7D6B]/15"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      تذكير واتساب
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
