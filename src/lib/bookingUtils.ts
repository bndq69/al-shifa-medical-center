import {
  ANY_DOCTOR_ID,
  DOCTORS,
  RECEPTION_WHATSAPP_NUMBER,
  formatLocalDateISO,
} from "@/data/mockData";
import { Booking, ClinicId, DayOption, Doctor } from "@/types/booking";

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

export function formatWorkingDaysAr(workingDays: number[]): string {
  const order = [6, 0, 1, 2, 3, 4];
  return order
    .filter((d) => workingDays.includes(d))
    .map((d) => ARABIC_DAYS[d])
    .join("، ");
}

export function formatDateAr(dateISO: string): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const dayName = ARABIC_DAYS[date.getDay()];
  const monthName = ARABIC_MONTHS[m - 1];
  return `${dayName}، ${d} ${monthName}`;
}

export function getUpcomingWorkingDays(
  clinicId: ClinicId,
  doctorId: string,
  baseDate: Date | null,
  maxDays = 7
): DayOption[] {
  if (!baseDate) return [];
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

  const todayISO = formatLocalDateISO(baseDate);
  const options: DayOption[] = [];
  const cursor = new Date(baseDate);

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
        labelAr: isToday ? `اليوم (${dayNameAr} ${dayNum} ${monthAr})` : `${dayNameAr}، ${dayNum} ${monthAr}`,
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
  bookings: Booking[],
  doctorId: string,
  dateISO: string,
  timeSlot: string
): boolean {
  return bookings.some(
    (b) =>
      b.doctorId === doctorId &&
      b.dateISO === dateISO &&
      b.timeSlot === timeSlot &&
      b.status !== "ملغي"
  );
}

export function getAvailableDoctorForSlot(
  bookings: Booking[],
  clinicId: ClinicId,
  doctorId: string,
  dateISO: string,
  timeSlot: string
): Doctor | null {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  if (dayOfWeek === 5) return null;

  if (doctorId !== ANY_DOCTOR_ID) {
    const doc = DOCTORS.find((item) => item.id === doctorId);
    if (!doc || !doc.workingDays.includes(dayOfWeek)) return null;
    return isDoctorBooked(bookings, doc.id, dateISO, timeSlot) ? null : doc;
  }

  const candidates = DOCTORS.filter(
    (doc) => doc.clinicId === clinicId && doc.workingDays.includes(dayOfWeek)
  );
  return (
    candidates.find((doc) => !isDoctorBooked(bookings, doc.id, dateISO, timeSlot)) ??
    null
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
    `• العيادة: ${params.clinicName}`,
    `• الدكتور: ${params.doctorName}`,
    `• اليوم: ${formatDateAr(params.dateISO)}`,
    `• الموعد: ${formatTimeSlotAr(params.timeSlot)}`,
    `• اسم المريض: ${params.patientName}`,
    `• رقم الموبايل: ${params.phone}`,
    `• نوع الزيارة: ${params.visitType}`,
  ].join("\n");

  return `https://wa.me/${RECEPTION_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppReminderUrl(params: {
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
    `مرحبًا ${params.patientName}، تذكير بموعدك اليوم في مركز الشفاء الطبي (بورسعيد - حي الشرق):`,
    `• العيادة: ${params.clinicName}`,
    `• الدكتور: ${params.doctorName}`,
    `• الموعد: ${formatTimeSlotAr(params.timeSlot)} (${formatDateAr(params.dateISO)})`,
    "في انتظار تشريفكم.",
  ].join("\n");

  return `https://wa.me/${internationalPhone}?text=${encodeURIComponent(message)}`;
}
