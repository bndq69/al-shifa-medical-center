import {
  ANY_DOCTOR_ID,
  DOCTORS,
  getReceptionWhatsAppNumber,
} from "@/data/clinicData";
import { BookingStatus, ClinicId, DayOption, Doctor } from "@/types/booking";

const ARABIC_DAYS: Record<number, string> = {
  0: "الأحد",
  1: "الإثنين",
  2: "الثلاثاء",
  3: "الأربعاء",
  4: "الخميس",
  5: "الجمعة",
  6: "السبت",
};

const ARABIC_MONTHS: string[] = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export interface SlotOccupation {
  doctorId: string;
  dateISO: string;
  timeSlot: string;
  status?: BookingStatus;
}

export interface CairoNow {
  dateISO: string;
  minutesOfDay: number;
}

export function getCairoNow(referenceDate: Date = new Date()): CairoNow {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(referenceDate);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  const rawHour = Number(getPart("hour"));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(getPart("minute"));

  return {
    dateISO: `${year}-${month}-${day}`,
    minutesOfDay: hour * 60 + minute,
  };
}

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(dateISO: string): Date {
  const [y, m, d] = dateISO.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isSlotInPast(
  dateISO: string,
  timeSlot: string,
  cairoNow: CairoNow = getCairoNow()
): boolean {
  if (dateISO < cairoNow.dateISO) return true;
  if (dateISO > cairoNow.dateISO) return false;
  const [hStr, mStr] = timeSlot.split(":");
  const slotMinutes = Number(hStr) * 60 + Number(mStr);
  return slotMinutes <= cairoNow.minutesOfDay;
}

export function makeSlotDocId(
  doctorId: string,
  dateISO: string,
  timeSlot: string
): string {
  return `${doctorId}__${dateISO}__${timeSlot}`;
}

export function generateBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SH-${code}`;
}

export function formatWorkingDaysAr(workingDays: number[]): string {
  const order = [6, 0, 1, 2, 3, 4];
  return order
    .filter((d) => workingDays.includes(d))
    .map((d) => ARABIC_DAYS[d])
    .join("، ");
}

export function formatDateAr(dateISO: string): string {
  const [, m, d] = dateISO.split("-").map(Number);
  const date = parseISODate(dateISO);
  const dayName = ARABIC_DAYS[date.getDay()];
  const monthName = ARABIC_MONTHS[m - 1];
  return `${dayName}، ${d} ${monthName}`;
}

export function getUpcomingWorkingDays(
  clinicId: ClinicId,
  doctorId: string,
  todayISO: string | null,
  maxDays = 7
): DayOption[] {
  if (!todayISO) return [];
  const clinicDoctors = DOCTORS.filter((d) => d.clinicId === clinicId);
  const allowedDays = new Set<number>();

  if (doctorId === ANY_DOCTOR_ID) {
    clinicDoctors.forEach((doc) =>
      doc.workingDays.forEach((day) => allowedDays.add(day))
    );
  } else {
    const selected = clinicDoctors.find((d) => d.id === doctorId);
    selected?.workingDays.forEach((day) => allowedDays.add(day));
  }

  const options: DayOption[] = [];
  const cursor = parseISODate(todayISO);

  for (let i = 0; i < 21 && options.length < maxDays; i++) {
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 5 && allowedDays.has(dayOfWeek)) {
      const dateISO = formatLocalDateISO(cursor);
      const dayNameAr = ARABIC_DAYS[dayOfWeek];
      const dayNum = cursor.getDate();
      const monthAr = ARABIC_MONTHS[cursor.getMonth()];
      const isToday = dateISO === todayISO;
      options.push({
        dateISO,
        dayNameAr,
        labelAr: isToday
          ? `اليوم (${dayNameAr} ${dayNum} ${monthAr})`
          : `${dayNameAr}، ${dayNum} ${monthAr}`,
        isToday,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return options;
}

export function generateTimeSlots(durationMinutes: 20 | 30): string[] {
  const slots: string[] = [];
  const startMinutes = 10 * 60; // 10:00 AM
  const endMinutes = 22 * 60; // 10:00 PM

  for (
    let mins = startMinutes;
    mins + durationMinutes <= endMinutes;
    mins += durationMinutes
  ) {
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    slots.push(`${hh}:${mm}`);
  }

  return slots;
}

export function formatTimeSlotAr(timeSlot: string): string {
  const [hStr, mStr] = timeSlot.split(":");
  const hour24 = Number(hStr);
  const period = hour24 < 12 ? "ص" : "م";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function isDoctorBooked(
  occupiedSlots: SlotOccupation[],
  doctorId: string,
  dateISO: string,
  timeSlot: string
): boolean {
  return occupiedSlots.some(
    (s) =>
      s.doctorId === doctorId &&
      s.dateISO === dateISO &&
      s.timeSlot === timeSlot &&
      s.status !== "ملغي"
  );
}

export function getCandidateDoctorsForSlot(
  occupiedSlots: SlotOccupation[],
  clinicId: ClinicId,
  doctorId: string,
  dateISO: string,
  timeSlot: string
): Doctor[] {
  const dayOfWeek = parseISODate(dateISO).getDay();
  if (dayOfWeek === 5) return [];

  if (doctorId !== ANY_DOCTOR_ID) {
    const doc = DOCTORS.find((item) => item.id === doctorId);
    if (!doc || !doc.workingDays.includes(dayOfWeek)) return [];
    return isDoctorBooked(occupiedSlots, doc.id, dateISO, timeSlot) ? [] : [doc];
  }

  return DOCTORS.filter(
    (doc) =>
      doc.clinicId === clinicId &&
      doc.workingDays.includes(dayOfWeek) &&
      !isDoctorBooked(occupiedSlots, doc.id, dateISO, timeSlot)
  );
}

export function getAvailableDoctorForSlot(
  occupiedSlots: SlotOccupation[],
  clinicId: ClinicId,
  doctorId: string,
  dateISO: string,
  timeSlot: string
): Doctor | null {
  return (
    getCandidateDoctorsForSlot(
      occupiedSlots,
      clinicId,
      doctorId,
      dateISO,
      timeSlot
    )[0] ?? null
  );
}

export function validateEgyptianMobile(phone: string): string | null {
  const cleaned = phone.trim().replace(/[\s-]/g, "");
  if (!cleaned) {
    return "يرجى إدخال رقم الموبايل.";
  }
  if (!/^01[0125][0-9]{8}$/.test(cleaned)) {
    return "رقم الموبايل غير صحيح. يجب أن يتكون من 11 رقمًا ويبدأ بـ 010 أو 011 أو 012 أو 015.";
  }
  return null;
}

export function buildWhatsAppBookingUrl(params: {
  bookingCode: string;
  clinicName: string;
  doctorName: string;
  dateISO: string;
  timeSlot: string;
  patientName: string;
  phone: string;
  visitType: string;
}): string {
  const message = [
    "السلام عليكم، أرغب في تأكيد حجز موعد في مركز الشفاء الطبي:",
    `• كود الحجز: ${params.bookingCode}`,
    `• العيادة: ${params.clinicName}`,
    `• الدكتور: ${params.doctorName}`,
    `• اليوم: ${formatDateAr(params.dateISO)}`,
    `• الموعد: ${formatTimeSlotAr(params.timeSlot)}`,
    `• اسم المريض: ${params.patientName}`,
    `• رقم الموبايل: ${params.phone}`,
    `• نوع الزيارة: ${params.visitType}`,
  ].join("\n");

  return `https://wa.me/${getReceptionWhatsAppNumber()}?text=${encodeURIComponent(
    message
  )}`;
}

export function buildWhatsAppReminderUrl(params: {
  bookingCode: string;
  clinicName: string;
  doctorName: string;
  dateISO: string;
  timeSlot: string;
  patientName: string;
  patientPhone: string;
}): string {
  const internationalPhone = params.patientPhone.startsWith("0")
    ? `2${params.patientPhone}`
    : params.patientPhone;
  const message = [
    `مرحبًا ${params.patientName}، تذكير بموعدك في مركز الشفاء الطبي (بورسعيد - حي الشرق):`,
    `• كود الحجز: ${params.bookingCode}`,
    `• العيادة: ${params.clinicName}`,
    `• الدكتور: ${params.doctorName}`,
    `• الموعد: ${formatTimeSlotAr(params.timeSlot)} (${formatDateAr(params.dateISO)})`,
    "في انتظار تشريفكم.",
  ].join("\n");

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(
    message
  )}`;
}

export function buildWhatsAppInquiryUrl(): string {
  const message =
    "السلام عليكم، لدي استفسار بخصوص مواعيد العيادات في مركز الشفاء الطبي.";
  return `https://wa.me/${getReceptionWhatsAppNumber()}?text=${encodeURIComponent(
    message
  )}`;
}

export function buildWhatsAppCancelOrChangeUrl(bookingCode?: string): string {
  const message = bookingCode
    ? `السلام عليكم، أرغب في تعديل أو إلغاء الحجز رقم ${bookingCode} في مركز الشفاء الطبي.`
    : "السلام عليكم، أرغب في تعديل أو إلغاء موعد محجوز في مركز الشفاء الطبي.\n• كود الحجز: ";
  return `https://wa.me/${getReceptionWhatsAppNumber()}?text=${encodeURIComponent(
    message
  )}`;
}
