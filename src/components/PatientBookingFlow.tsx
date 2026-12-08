"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Baby,
  Bone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartPulse,
  Loader2,
  Pencil,
  Smile,
  Sparkles,
  Stethoscope,
  UserCheck,
  Users,
} from "lucide-react";
import { ANY_DOCTOR_ID, CLINICS, DOCTORS } from "@/data/clinicData";
import {
  formatDateAr,
  formatTimeSlotAr,
  formatWorkingDaysAr,
  generateTimeSlots,
  getAvailableDoctorForSlot,
  getCairoNow,
  getUpcomingWorkingDays,
  isSlotInPast,
  validateEgyptianMobile,
} from "@/lib/bookingUtils";
import {
  SlotUnavailableError,
  createBookingWithSlotLock,
  subscribePublicSlots,
} from "@/lib/firebase/bookings";
import { useIsClient } from "@/lib/useIsClient";
import {
  Booking,
  Clinic,
  ClinicIconName,
  ClinicId,
  PublicSlot,
  VisitType,
} from "@/types/booking";

interface PatientBookingFlowProps {
  onBookingCreated: (booking: Booking) => void;
}

const STEP_LABELS = [
  "العيادة",
  "الدكتور",
  "اليوم",
  "الموعد",
  "البيانات",
];

function ClinicIcon({
  name,
  className,
}: {
  name: ClinicIconName;
  className?: string;
}) {
  switch (name) {
    case "smile":
      return <Smile className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "baby":
      return <Baby className={className} />;
    case "heart-pulse":
      return <HeartPulse className={className} />;
    case "bone":
      return <Bone className={className} />;
  }
}

export function PatientBookingFlow({
  onBookingCreated,
}: PatientBookingFlowProps) {
  const [step, setStep] = useState<number>(1);
  const [clinicId, setClinicId] = useState<ClinicId | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [dateISO, setDateISO] = useState<string | null>(null);
  const [timeSlot, setTimeSlot] = useState<string | null>(null);

  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [visitType, setVisitType] = useState<VisitType>("كشف جديد");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [slotsState, setSlotsState] = useState<{
    clinicId: ClinicId | null;
    slots: PublicSlot[];
    error: string | null;
  }>({
    clinicId: null,
    slots: [],
    error: null,
  });

  const isClient = useIsClient();
  const cairoNow = useMemo(
    () => (isClient ? getCairoNow() : null),
    [isClient]
  );

  useEffect(() => {
    if (!clinicId || !cairoNow) return;
    const activeClinicId = clinicId;

    const unsubscribe = subscribePublicSlots(
      activeClinicId,
      cairoNow.dateISO,
      (slots) => {
        setSlotsState({ clinicId: activeClinicId, slots, error: null });
      },
      () => {
        setSlotsState({
          clinicId: activeClinicId,
          slots: [],
          error:
            "تعذر تحميل المواعيد المتاحة حاليًا. يرجى التحقق من اتصال الإنترنت.",
        });
      }
    );

    return () => unsubscribe();
  }, [clinicId, cairoNow]);

  const occupiedSlots = useMemo(
    () => (slotsState.clinicId === clinicId ? slotsState.slots : []),
    [slotsState, clinicId]
  );
  const slotsLoading = Boolean(clinicId && slotsState.clinicId !== clinicId);
  const slotsError =
    slotsState.clinicId === clinicId ? slotsState.error : null;

  const selectedClinic: Clinic | undefined = useMemo(
    () => CLINICS.find((c) => c.id === clinicId),
    [clinicId]
  );

  const selectedDoctor = useMemo(
    () =>
      doctorId && doctorId !== ANY_DOCTOR_ID
        ? DOCTORS.find((d) => d.id === doctorId)
        : undefined,
    [doctorId]
  );

  const clinicDoctors = useMemo(
    () => (clinicId ? DOCTORS.filter((d) => d.clinicId === clinicId) : []),
    [clinicId]
  );

  const dayOptions = useMemo(() => {
    if (!clinicId || !doctorId || !cairoNow) return [];
    return getUpcomingWorkingDays(clinicId, doctorId, cairoNow.dateISO, 7);
  }, [clinicId, doctorId, cairoNow]);

  const timeSlots = useMemo(() => {
    if (!selectedClinic) return [];
    return generateTimeSlots(selectedClinic.durationMinutes);
  }, [selectedClinic]);

  const currentCairo = isClient ? getCairoNow() : null;

  const visibleSlots = useMemo(() => {
    if (!dateISO || !currentCairo) return [];
    return timeSlots.filter((slot) => !isSlotInPast(dateISO, slot, currentCairo));
  }, [dateISO, timeSlots, currentCairo]);

  const selectedFeeEgp = useMemo(() => {
    if (!selectedClinic) return null;
    return visitType === "كشف جديد"
      ? selectedClinic.consultationFeeEgp
      : selectedClinic.followUpFeeEgp;
  }, [selectedClinic, visitType]);

  const handleSelectClinic = (id: ClinicId) => {
    setClinicId(id);
    setDoctorId(null);
    setDateISO(null);
    setTimeSlot(null);
    setFormError(null);
    setStep(2);
  };

  const handleSelectDoctor = (id: string) => {
    setDoctorId(id);
    setDateISO(null);
    setTimeSlot(null);
    setFormError(null);
    setStep(3);
  };

  const handleSelectDay = (iso: string) => {
    setDateISO(iso);
    setTimeSlot(null);
    setFormError(null);
    setStep(4);
  };

  const handleSelectTime = (slot: string) => {
    setTimeSlot(slot);
    setFormError(null);
    setStep(5);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicId || !doctorId || !dateISO || !timeSlot || isSubmitting) return;

    const trimmedName = patientName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError("يرجى إدخال اسم المريض أو الطفل (من حرفين إلى 80 حرفًا).");
      return;
    }

    const phoneErr = validateEgyptianMobile(phone);
    if (phoneErr) {
      setFormError(phoneErr);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const booking = await createBookingWithSlotLock({
        clinicId,
        doctorId,
        dateISO,
        timeSlot,
        patientName: trimmedName,
        phone,
        visitType,
        source: "online",
        occupiedSlots,
      });
      onBookingCreated(booking);
    } catch (err) {
      if (err instanceof SlotUnavailableError) {
        setFormError(err.message);
        setTimeSlot(null);
        setStep(4);
      } else {
        setFormError(
          "حدث خطأ أثناء تسجيل الحجز. يرجى المحاولة مرة أخرى بعد قليل."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const doctorLabel =
    doctorId === ANY_DOCTOR_ID
      ? "أي دكتور متاح"
      : (selectedDoctor?.nameAr ?? "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
      {/* Progress indicator */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-1">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const isCurrent = step === stepNum;
            const isCompleted = step > stepNum;
            const canJump = isCompleted && !isSubmitting;

            return (
              <button
                key={label}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && setStep(stepNum)}
                className={`flex flex-1 flex-col items-center gap-1 text-center ${
                  canJump ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isCurrent
                      ? "bg-[#2E7D6B] text-white"
                      : isCompleted
                      ? "bg-[#E8F5F1] text-[#2E7D6B]"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {stepNum}
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    isCurrent
                      ? "font-bold text-[#2E7D6B]"
                      : isCompleted
                      ? "text-slate-700"
                      : "text-slate-400"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#2E7D6B] transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>

        {/* Selected-so-far breadcrumb pills on intermediate steps */}
        {step > 1 && step < 5 && selectedClinic && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-full bg-[#E8F5F1] px-2.5 py-1 font-semibold text-[#2E7D6B]">
              {selectedClinic.nameAr}
            </span>
            {step > 2 && doctorLabel && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                {doctorLabel}
              </span>
            )}
            {step > 3 && dateISO && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                {formatDateAr(dateISO)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Step 1: Select Clinic */}
      {step === 1 && (
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            1. اختر العيادة
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            اختر التخصص الطبي المطلوب لعرض الأطباء المتاحين والأسعار
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {CLINICS.map((clinic) => {
              const isSelected = clinicId === clinic.id;
              return (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => handleSelectClinic(clinic.id)}
                  className={`flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-xl border p-3.5 text-center transition-all ${
                    isSelected
                      ? "border-[#2E7D6B] bg-[#E8F5F1] text-[#2E7D6B]"
                      : "border-slate-200 bg-white text-slate-800 hover:border-[#2E7D6B]/50 hover:bg-[#E8F5F1]/40"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      isSelected
                        ? "bg-[#2E7D6B] text-white"
                        : "bg-[#E8F5F1] text-[#2E7D6B]"
                    }`}
                  >
                    <ClinicIcon name={clinic.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">{clinic.nameAr}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      الكشف {clinic.consultationFeeEgp} ج.م • {clinic.durationMinutes} د
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Select Doctor */}
      {step === 2 && selectedClinic && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                2. اختر الدكتور ({selectedClinic.nameAr})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                اختر طبيبًا محددًا أو «أي دكتور متاح» لأقرب موعد
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
              رجوع
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => handleSelectDoctor(ANY_DOCTOR_ID)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-right transition-all ${
                doctorId === ANY_DOCTOR_ID
                  ? "border-[#2E7D6B] bg-[#E8F5F1]"
                  : "border-slate-200 bg-white hover:border-[#2E7D6B]/50 hover:bg-[#E8F5F1]/30"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F5F1] text-[#2E7D6B]">
                  <Users className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-slate-900">
                    أي دكتور متاح
                  </div>
                  <div className="text-xs leading-relaxed text-slate-500">
                    اختيار تلقائي لأول طبيب متاح في الموعد المناسب لك
                  </div>
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            {clinicDoctors.map((doc) => {
              const isSelected = doctorId === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleSelectDoctor(doc.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-right transition-all ${
                    isSelected
                      ? "border-[#2E7D6B] bg-[#E8F5F1]"
                      : "border-slate-200 bg-white hover:border-[#2E7D6B]/50 hover:bg-[#E8F5F1]/30"
                  }`}
                >
                  <div className="flex items-start gap-3.5 sm:items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#2E7D6B]">
                      <Stethoscope className="h-5 w-5" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-slate-900">
                        {doc.nameAr}
                      </div>
                      <div className="text-xs leading-relaxed text-slate-500">
                        {doc.specialtyAr}
                      </div>
                      <div className="pt-0.5 text-[11px] font-medium leading-relaxed text-[#2E7D6B]">
                        أيام العمل: {formatWorkingDaysAr(doc.workingDays)}
                      </div>
                    </div>
                  </div>
                  <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Select Day */}
      {step === 3 && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                3. اختر اليوم
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                الأيام المتاحة حسب جدول الطبيب (الجمعة إجازة)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
              رجوع
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {dayOptions.map((day) => {
              const isSelected = dateISO === day.dateISO;
              return (
                <button
                  key={day.dateISO}
                  type="button"
                  onClick={() => handleSelectDay(day.dateISO)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-right text-sm font-semibold transition-all ${
                    isSelected
                      ? "border-[#2E7D6B] bg-[#E8F5F1] text-[#2E7D6B]"
                      : "border-slate-200 bg-white text-slate-800 hover:border-[#2E7D6B]/50 hover:bg-[#E8F5F1]/30"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#2E7D6B]" />
                    {day.labelAr}
                  </span>
                  <ChevronLeft className="h-4 w-4 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 4: Select Free Time Slot */}
      {step === 4 && selectedClinic && clinicId && doctorId && dateISO && (
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                4. اختر الموعد المناسب
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                مدة الكشف: {selectedClinic.durationMinutes} دقيقة (من 10 ص إلى 10 م)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
              رجوع
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {slotsError && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{slotsError}</span>
            </div>
          )}

          {slotsLoading ? (
            <div className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#2E7D6B]" />
              <span>جاري تحميل المواعيد المتاحة...</span>
            </div>
          ) : visibleSlots.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                انتهت مواعيد العمل المتاحة لهذا اليوم.
              </p>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#2E7D6B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#246355]"
              >
                <Calendar className="h-4 w-4" />
                اختر يومًا آخر
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {visibleSlots.map((slot) => {
                const availableDoc = getAvailableDoctorForSlot(
                  occupiedSlots,
                  clinicId,
                  doctorId,
                  dateISO,
                  slot
                );
                const isBooked = !availableDoc;
                const isSelected = timeSlot === slot;

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isBooked}
                    onClick={() => handleSelectTime(slot)}
                    className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold transition-all ${
                      isBooked
                        ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                        : isSelected
                        ? "border-[#2E7D6B] bg-[#2E7D6B] text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:border-[#2E7D6B] hover:bg-[#E8F5F1]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0" />
                      {formatTimeSlotAr(slot)}
                    </span>
                    {isBooked && (
                      <span className="mt-0.5 text-[10px] no-underline">
                        محجوز
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 5: Patient Details Form */}
      {step === 5 && selectedClinic && dateISO && timeSlot && (
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                5. مراجعة الموعد وبيانات المريض
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                بيانات أساسية لتأكيد الحجز فقط (بدون أي تفاصيل طبية)
              </p>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setStep(4)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" />
              رجوع
            </button>
          </div>

          {/* Booking Summary Card before confirmation */}
          <div className="mt-4 rounded-xl border border-[#2E7D6B]/25 bg-[#E8F5F1]/55 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2E7D6B]">
                ملخص الموعد المختار
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D6B] hover:underline disabled:opacity-50"
              >
                <Pencil className="h-3 w-3" />
                تغيير
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-700 sm:grid-cols-4">
              <div>
                <span className="text-slate-500">العيادة: </span>
                <span className="font-bold text-slate-900">
                  {selectedClinic.nameAr}
                </span>
              </div>
              <div>
                <span className="text-slate-500">الدكتور: </span>
                <span className="font-bold text-slate-900">{doctorLabel}</span>
              </div>
              <div>
                <span className="text-slate-500">اليوم: </span>
                <span className="font-bold text-slate-900">
                  {formatDateAr(dateISO)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">الموعد: </span>
                <span className="font-bold text-[#2E7D6B]">
                  {formatTimeSlotAr(timeSlot)}
                </span>
              </div>
            </div>
            {selectedFeeEgp !== null && (
              <div className="mt-2 border-t border-[#2E7D6B]/15 pt-2 text-xs text-slate-700">
                الرسوم المستحقة بالمركز (نقدي):{" "}
                <span className="font-bold text-[#2E7D6B]">
                  {selectedFeeEgp} جنيه مصري
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="patient-name"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                الاسم (المريض أو الطفل)
              </label>
              <input
                id="patient-name"
                type="text"
                required
                maxLength={80}
                value={patientName}
                onChange={(e) => {
                  setPatientName(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="مثال: أحمد محمد علي"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E7D6B] focus:outline-none focus:ring-2 focus:ring-[#2E7D6B]/20"
              />
            </div>

            <div>
              <label
                htmlFor="patient-phone"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                رقم الموبايل
              </label>
              <input
                id="patient-phone"
                type="tel"
                inputMode="numeric"
                dir="ltr"
                required
                maxLength={11}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder="01012345678"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E7D6B] focus:outline-none focus:ring-2 focus:ring-[#2E7D6B]/20"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                رقم موبايل مصري من 11 رقمًا (يبدأ بـ 010 أو 011 أو 012 أو 015)
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-semibold text-slate-800">
                نوع الزيارة
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(["كشف جديد", "متابعة"] as VisitType[]).map((type) => {
                  const active = visitType === type;
                  const fee =
                    type === "كشف جديد"
                      ? selectedClinic.consultationFeeEgp
                      : selectedClinic.followUpFeeEgp;
                  return (
                    <label
                      key={type}
                      className={`flex min-h-[48px] cursor-pointer flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-all ${
                        active
                          ? "border-[#2E7D6B] bg-[#E8F5F1] text-[#2E7D6B]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="visitType"
                        value={type}
                        checked={active}
                        onChange={() => setVisitType(type)}
                        className="sr-only"
                      />
                      <span className="text-sm font-semibold">{type}</span>
                      <span className="text-[11px] opacity-80">{fee} ج.م</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 sm:text-sm"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D6B] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#246355] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>جاري تأكيد الحجز...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-5 w-5" />
                  <span>تأكيد الحجز</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
