import { FirebaseError } from "firebase/app";
import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import {
  SlotOccupation,
  generateBookingCode,
  getCairoNow,
  getCandidateDoctorsForSlot,
  isSlotInPast,
  makeSlotDocId,
} from "@/lib/bookingUtils";
import {
  Booking,
  BookingSource,
  BookingStatus,
  ClinicId,
  PublicSlot,
  VisitType,
} from "@/types/booking";

export class SlotUnavailableError extends Error {
  constructor(
    message = "عذرًا، تم حجز هذا الموعد للتو. يرجى اختيار وقت آخر."
  ) {
    super(message);
    this.name = "SlotUnavailableError";
  }
}

function timestampToISO(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return new Date().toISOString();
}

export function subscribePublicSlots(
  clinicId: ClinicId,
  minDateISO: string,
  onUpdate: (slots: PublicSlot[]) => void,
  onError?: (error: Error) => void
): () => void {
  const db = getFirebaseDb();
  const q = query(
    collection(db, "public_slots"),
    where("clinicId", "==", clinicId),
    where("dateISO", ">=", minDateISO)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const slots: PublicSlot[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          clinicId: data.clinicId as ClinicId,
          doctorId: String(data.doctorId ?? ""),
          dateISO: String(data.dateISO ?? ""),
          timeSlot: String(data.timeSlot ?? ""),
          bookingId: String(data.bookingId ?? ""),
        };
      });
      onUpdate(slots);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribeReceptionBookings(
  onUpdate: (bookings: Booking[]) => void,
  onError?: (error: Error) => void
): () => void {
  const db = getFirebaseDb();
  const q = query(
    collection(db, "bookings"),
    orderBy("dateISO", "asc"),
    orderBy("timeSlot", "asc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const bookings: Booking[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          bookingCode: String(data.bookingCode ?? ""),
          clinicId: data.clinicId as ClinicId,
          doctorId: String(data.doctorId ?? ""),
          dateISO: String(data.dateISO ?? ""),
          timeSlot: String(data.timeSlot ?? ""),
          slotDocId: String(data.slotDocId ?? ""),
          patientName: String(data.patientName ?? ""),
          phone: String(data.phone ?? ""),
          visitType: data.visitType as VisitType,
          status: data.status as BookingStatus,
          source: (data.source as BookingSource) ?? "online",
          createdAt: timestampToISO(data.createdAt),
          updatedAt: timestampToISO(data.updatedAt),
        };
      });
      onUpdate(bookings);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export interface CreateBookingInput {
  clinicId: ClinicId;
  doctorId: string;
  dateISO: string;
  timeSlot: string;
  patientName: string;
  phone: string;
  visitType: VisitType;
  source: BookingSource;
  initialStatus?: "قيد الانتظار" | "مؤكد";
  occupiedSlots: SlotOccupation[];
}

export async function createBookingWithSlotLock(
  input: CreateBookingInput
): Promise<Booking> {
  if (input.source === "online" && isSlotInPast(input.dateISO, input.timeSlot, getCairoNow())) {
    throw new SlotUnavailableError("عذرًا، انتهى وقت هذا الموعد. يرجى اختيار موعد قادم.");
  }

  const candidates = getCandidateDoctorsForSlot(
    input.occupiedSlots,
    input.clinicId,
    input.doctorId,
    input.dateISO,
    input.timeSlot
  );

  if (candidates.length === 0) {
    throw new SlotUnavailableError();
  }

  const db = getFirebaseDb();
  const cleanedPhone = input.phone.trim().replace(/[\s-]/g, "");
  const trimmedName = input.patientName.trim();
  const status: BookingStatus =
    input.source === "reception" ? (input.initialStatus ?? "مؤكد") : "قيد الانتظار";

  for (const candidate of candidates) {
    const bookingRef = doc(collection(db, "bookings"));
    const slotDocId = makeSlotDocId(candidate.id, input.dateISO, input.timeSlot);
    const slotRef = doc(db, "public_slots", slotDocId);
    const bookingCode = generateBookingCode();

    const batch = writeBatch(db);
    batch.set(slotRef, {
      clinicId: input.clinicId,
      doctorId: candidate.id,
      dateISO: input.dateISO,
      timeSlot: input.timeSlot,
      bookingId: bookingRef.id,
      createdAt: serverTimestamp(),
    });
    batch.set(bookingRef, {
      bookingCode,
      clinicId: input.clinicId,
      doctorId: candidate.id,
      dateISO: input.dateISO,
      timeSlot: input.timeSlot,
      slotDocId,
      patientName: trimmedName,
      phone: cleanedPhone,
      visitType: input.visitType,
      status,
      source: input.source,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      const nowISO = new Date().toISOString();
      return {
        id: bookingRef.id,
        bookingCode,
        clinicId: input.clinicId,
        doctorId: candidate.id,
        dateISO: input.dateISO,
        timeSlot: input.timeSlot,
        slotDocId,
        patientName: trimmedName,
        phone: cleanedPhone,
        visitType: input.visitType,
        status,
        source: input.source,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
    } catch (err) {
      if (
        err instanceof FirebaseError &&
        (err.code === "permission-denied" || err.code === "already-exists")
      ) {
        // Concurrent booking took this doctor's slot; try next candidate if "any".
        continue;
      }
      throw err;
    }
  }

  throw new SlotUnavailableError();
}

export async function updateBookingStatus(
  booking: Booking,
  nextStatus: "مؤكد" | "ملغي"
): Promise<void> {
  if (booking.status === nextStatus) return;

  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const bookingRef = doc(db, "bookings", booking.id);

  batch.update(bookingRef, {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  if (nextStatus === "ملغي" && booking.status !== "ملغي") {
    batch.delete(doc(db, "public_slots", booking.slotDocId));
  }

  await batch.commit();
}

export async function rescheduleBooking(
  booking: Booking,
  params: {
    doctorId: string;
    dateISO: string;
    timeSlot: string;
  }
): Promise<void> {
  const nextSlotDocId = makeSlotDocId(
    params.doctorId,
    params.dateISO,
    params.timeSlot
  );

  if (nextSlotDocId === booking.slotDocId && booking.status !== "ملغي") {
    return;
  }

  const db = getFirebaseDb();
  const batch = writeBatch(db);

  if (booking.status !== "ملغي" && booking.slotDocId !== nextSlotDocId) {
    batch.delete(doc(db, "public_slots", booking.slotDocId));
  }

  batch.set(doc(db, "public_slots", nextSlotDocId), {
    clinicId: booking.clinicId,
    doctorId: params.doctorId,
    dateISO: params.dateISO,
    timeSlot: params.timeSlot,
    bookingId: booking.id,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, "bookings", booking.id), {
    doctorId: params.doctorId,
    dateISO: params.dateISO,
    timeSlot: params.timeSlot,
    slotDocId: nextSlotDocId,
    status: booking.status === "ملغي" ? "مؤكد" : booking.status,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    if (
      err instanceof FirebaseError &&
      (err.code === "permission-denied" || err.code === "already-exists")
    ) {
      throw new SlotUnavailableError(
        "الموعد المختار محجوز بالفعل لهذا الطبيب. يرجى اختيار موعد آخر."
      );
    }
    throw err;
  }
}
