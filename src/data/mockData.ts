import { Booking, Clinic, Doctor } from "@/types/booking";

export const RECEPTION_WHATSAPP_NUMBER = "201000000000";
export const ANY_DOCTOR_ID = "any";

export const CLINICS: Clinic[] = [
  { id: "dental", nameAr: "أسنان", durationMinutes: 20, iconName: "smile" },
  { id: "dermatology", nameAr: "جلدية", durationMinutes: 20, iconName: "sparkles" },
  { id: "pediatrics", nameAr: "أطفال", durationMinutes: 30, iconName: "baby" },
  { id: "obgyn", nameAr: "نساء وتوليد", durationMinutes: 30, iconName: "heart-pulse" },
  { id: "orthopedics", nameAr: "عظام", durationMinutes: 30, iconName: "bone" },
];

export const DOCTORS: Doctor[] = [
  {
    id: "doc-ahmed",
    nameAr: "د. أحمد المنشاوي",
    clinicId: "dental",
    specialtyAr: "أخصائي طب وجراحة الفم والأسنان",
    workingDays: [6, 1, 3],
  },
  {
    id: "doc-sara",
    nameAr: "د. سارة فؤاد",
    clinicId: "dental",
    specialtyAr: "أخصائية تقويم وتجميل الأسنان",
    workingDays: [0, 2, 4],
  },
  {
    id: "doc-nada",
    nameAr: "د. ندى الشريف",
    clinicId: "dermatology",
    specialtyAr: "أخصائية الأمراض الجلدية والتجميل",
    workingDays: [6, 0, 2, 4],
  },
  {
    id: "doc-mohamed",
    nameAr: "د. محمد أبو زيد",
    clinicId: "pediatrics",
    specialtyAr: "استشاري طب الأطفال وحديثي الولادة",
    workingDays: [6, 1, 3, 4],
  },
  {
    id: "doc-heba",
    nameAr: "د. هبة عبد الرحمن",
    clinicId: "pediatrics",
    specialtyAr: "أخصائية طب الأطفال",
    workingDays: [0, 2],
  },
  {
    id: "doc-mona",
    nameAr: "د. منى الجندي",
    clinicId: "obgyn",
    specialtyAr: "استشارية أمراض النساء والتوليد",
    workingDays: [6, 0, 2, 3],
  },
  {
    id: "doc-rania",
    nameAr: "د. رانيا حسن",
    clinicId: "obgyn",
    specialtyAr: "أخصائية النساء والتوليد",
    workingDays: [1, 4],
  },
  {
    id: "doc-tarek",
    nameAr: "د. طارق السعيد",
    clinicId: "orthopedics",
    specialtyAr: "استشاري جراحة العظام والمفاصل",
    workingDays: [6, 1, 2, 4],
  },
];

export function formatLocalDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getInitialSampleBookings(): Booking[] {
  const today = new Date();
  // If today is Friday (5), anchor sample schedule to Saturday so reception sees active slots
  const anchor = new Date(today);
  if (anchor.getDay() === 5) {
    anchor.setDate(anchor.getDate() + 1);
  }
  const dateISO = formatLocalDateISO(anchor);
  const dayOfWeek = anchor.getDay();

  const pickDoctorForClinic = (clinicId: Clinic["id"]) => {
    const working = DOCTORS.find(
      (d) => d.clinicId === clinicId && d.workingDays.includes(dayOfWeek)
    );
    return working ?? DOCTORS.find((d) => d.clinicId === clinicId)!;
  };

  const dentalDoc = pickDoctorForClinic("dental");
  const dermDoc = pickDoctorForClinic("dermatology");
  const pedDoc = pickDoctorForClinic("pediatrics");
  const obgynDoc = pickDoctorForClinic("obgyn");

  return [
    {
      id: "sample-1",
      clinicId: "dental",
      doctorId: dentalDoc.id,
      dateISO,
      timeSlot: "10:20",
      patientName: "ياسين كريم محمود",
      phone: "01012345678",
      visitType: "كشف جديد",
      status: "مؤكد",
      createdAt: new Date().toISOString(),
    },
    {
      id: "sample-2",
      clinicId: "pediatrics",
      doctorId: pedDoc.id,
      dateISO,
      timeSlot: "11:00",
      patientName: "ليلى عمرو حسن",
      phone: "01198765432",
      visitType: "متابعة",
      status: "قيد الانتظار",
      createdAt: new Date().toISOString(),
    },
    {
      id: "sample-3",
      clinicId: "dermatology",
      doctorId: dermDoc.id,
      dateISO,
      timeSlot: "12:00",
      patientName: "نورهان السيد علي",
      phone: "01234567890",
      visitType: "كشف جديد",
      status: "مؤكد",
      createdAt: new Date().toISOString(),
    },
    {
      id: "sample-4",
      clinicId: "obgyn",
      doctorId: obgynDoc.id,
      dateISO,
      timeSlot: "14:30",
      patientName: "سلمى طارق إبراهيم",
      phone: "01555667788",
      visitType: "متابعة",
      status: "قيد الانتظار",
      createdAt: new Date().toISOString(),
    },
  ];
}
