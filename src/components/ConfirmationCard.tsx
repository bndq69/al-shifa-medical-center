"use client";

import {
  Banknote,
  CalendarClock,
  CheckCircle2,
  MessageCircle,
  RotateCcw,
} from "lucide-react";
import { CLINICS, DOCTORS } from "@/data/clinicData";
import {
  buildWhatsAppBookingUrl,
  buildWhatsAppCancelOrChangeUrl,
  formatDateAr,
  formatTimeSlotAr,
} from "@/lib/bookingUtils";
import { Booking } from "@/types/booking";

interface ConfirmationCardProps {
  booking: Booking;
  onBookAnother: () => void;
}

export function ConfirmationCard({
  booking,
  onBookAnother,
}: ConfirmationCardProps) {
  const clinic = CLINICS.find((c) => c.id === booking.clinicId);
  const doctor = DOCTORS.find((d) => d.id === booking.doctorId);

  const clinicName = clinic?.nameAr ?? "";
  const doctorName = doctor?.nameAr ?? "";
  const visitFee = clinic
    ? booking.visitType === "كشف جديد"
      ? clinic.consultationFeeEgp
      : clinic.followUpFeeEgp
    : null;

  const whatsappUrl = buildWhatsAppBookingUrl({
    bookingCode: booking.bookingCode,
    clinicName,
    doctorName,
    dateISO: booking.dateISO,
    timeSlot: booking.timeSlot,
    patientName: booking.patientName,
    phone: booking.phone,
    visitType: booking.visitType,
  });

  const cancelOrChangeUrl = buildWhatsAppCancelOrChangeUrl(booking.bookingCode);

  const summaryRows = [
    { label: "كود الحجز", value: booking.bookingCode, dir: "ltr" as const },
    { label: "العيادة", value: clinicName },
    { label: "الدكتور", value: doctorName },
    { label: "اليوم", value: formatDateAr(booking.dateISO) },
    { label: "الموعد", value: formatTimeSlotAr(booking.timeSlot) },
    { label: "اسم المريض", value: booking.patientName },
    { label: "رقم الموبايل", value: booking.phone, dir: "ltr" as const },
    {
      label: "نوع الزيارة",
      value: visitFee
        ? `${booking.visitType} (${visitFee} ج.م)`
        : booking.visitType,
    },
  ];

  return (
    <section className="rounded-2xl border border-[#2E7D6B]/25 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5F1] text-[#2E7D6B]">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-slate-900 sm:text-xl">
          تم تسجيل طلب الحجز بنجاح
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          احتفظ بكود الحجز الموضح بالأسفل، وأرسل رسالة التأكيد عبر واتساب للاستقبال.
        </p>
      </div>

      <dl className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 px-4">
        {summaryRows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 py-2.5 text-sm"
          >
            <dt className="text-slate-500">{row.label}</dt>
            <dd
              dir={row.dir}
              className="text-left font-semibold text-slate-900 sm:text-right"
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#E8F5F1] px-3.5 py-2.5 text-xs font-medium text-[#2E7D6B] sm:text-sm">
        <Banknote className="h-4 w-4 shrink-0" />
        <span>
          {visitFee
            ? `الرسوم: ${visitFee} جنيه مصري (الدفع نقدي في المركز عند الحضور).`
            : "الدفع نقدي في المركز عند الحضور."}
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2E7D6B] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#246355]"
        >
          <MessageCircle className="h-5 w-5 shrink-0" />
          <span>تأكيد الحجز عبر واتساب</span>
        </a>

        <button
          type="button"
          onClick={onBookAnother}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4 shrink-0" />
          <span>حجز موعد آخر</span>
        </button>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3 text-center">
        <a
          href={cancelOrChangeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-medium text-slate-500 underline-offset-4 transition-colors hover:text-[#2E7D6B] hover:underline"
        >
          <CalendarClock className="h-3.5 w-3.5" />
          <span>تحتاج تعديل أو إلغاء هذا الموعد؟ تواصل مع الاستقبال بكود الحجز</span>
        </a>
      </div>
    </section>
  );
}
