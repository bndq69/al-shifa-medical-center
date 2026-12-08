export type ClinicId =
  | "dental"
  | "dermatology"
  | "pediatrics"
  | "obgyn"
  | "orthopedics";

export type ClinicIconName =
  | "smile"
  | "sparkles"
  | "baby"
  | "heart-pulse"
  | "bone";

export interface Clinic {
  id: ClinicId;
  nameAr: string;
  durationMinutes: 20 | 30;
  iconName: ClinicIconName;
  consultationFeeEgp: number;
  followUpFeeEgp: number;
}

export interface Doctor {
  id: string;
  nameAr: string;
  clinicId: ClinicId;
  specialtyAr: string;
  /** JS Date.getDay() values: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 6=Sat (5=Fri excluded) */
  workingDays: number[];
}

export type VisitType = "كشف جديد" | "متابعة";

export type BookingStatus = "قيد الانتظار" | "مؤكد" | "ملغي";

export type BookingSource = "online" | "reception";

export interface PublicSlot {
  id: string;
  clinicId: ClinicId;
  doctorId: string;
  dateISO: string;
  /** 24h format "HH:MM" */
  timeSlot: string;
  bookingId: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  clinicId: ClinicId;
  doctorId: string;
  dateISO: string;
  /** 24h format "HH:MM" for reliable chronological sorting */
  timeSlot: string;
  slotDocId: string;
  patientName: string;
  phone: string;
  visitType: VisitType;
  status: BookingStatus;
  source: BookingSource;
  createdAt: string;
  updatedAt: string;
}

export interface DayOption {
  dateISO: string;
  dayNameAr: string;
  labelAr: string;
  isToday: boolean;
}
