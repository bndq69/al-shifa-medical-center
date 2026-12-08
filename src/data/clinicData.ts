import { Clinic, Doctor } from "@/types/booking";

export const ANY_DOCTOR_ID = "any";

export const CLINIC_LOCATION = {
  cityAr: "بورسعيد - حي الشرق",
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    "مركز الشفاء الطبي حي الشرق بورسعيد"
  )}`,
};

export function getReceptionWhatsAppNumber(): string {
  const raw = process.env.NEXT_PUBLIC_RECEPTION_WHATSAPP_NUMBER ?? "201000000000";
  const cleaned = raw.replace(/[^\d]/g, "");
  return cleaned || "201000000000";
}

export const CLINICS: Clinic[] = [
  {
    id: "dental",
    nameAr: "أسنان",
    durationMinutes: 20,
    iconName: "smile",
    consultationFeeEgp: 250,
    followUpFeeEgp: 150,
  },
  {
    id: "dermatology",
    nameAr: "جلدية",
    durationMinutes: 20,
    iconName: "sparkles",
    consultationFeeEgp: 250,
    followUpFeeEgp: 150,
  },
  {
    id: "pediatrics",
    nameAr: "أطفال",
    durationMinutes: 30,
    iconName: "baby",
    consultationFeeEgp: 300,
    followUpFeeEgp: 150,
  },
  {
    id: "obgyn",
    nameAr: "نساء وتوليد",
    durationMinutes: 30,
    iconName: "heart-pulse",
    consultationFeeEgp: 300,
    followUpFeeEgp: 150,
  },
  {
    id: "orthopedics",
    nameAr: "عظام",
    durationMinutes: 30,
    iconName: "bone",
    consultationFeeEgp: 300,
    followUpFeeEgp: 150,
  },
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
