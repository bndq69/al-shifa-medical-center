"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  Filter,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Search,
  User,
  X,
} from "lucide-react";
import { CLINICS, DOCTORS } from "@/data/clinicData";
import {
  buildWhatsAppReminderUrl,
  formatDateAr,
  formatLocalDateISO,
  formatTimeSlotAr,
  generateTimeSlots,
  getCairoNow,
  getUpcomingWorkingDays,
  isDoctorBooked,
  parseISODate,
  validateEgyptianMobile,
} from "@/lib/bookingUtils";
import {
  SlotUnavailableError,
  createBookingWithSlotLock,
  rescheduleBooking,
  updateBookingStatus,
} from "@/lib/firebase/bookings";
import { Booking, BookingStatus, ClinicId, VisitType } from "@/types/booking";

interface ReceptionDashboardProps {
  bookings: Booking[];
  isLoading: boolean;
  loadError: string | null;
}

const STATUS_BADGES: Record<BookingStatus, string> = {
  "قيد الانتظار": "bg-amber-50 text-amber-700 border-amber-200",
  "مؤكد": "bg-[#E8F5F1] text-[#2E7D6B] border-[#2E7D6B]/30",
  "ملغي": "bg-slate-100 text-slate-500 border-slate-200 line-through",
};

function getTomorrowISO(todayISO: string): string {
  const d = parseISODate(todayISO);
  d.setDate(d.getDate() + 1);
  return formatLocalDateISO(d);
}

export function ReceptionDashboard({
  bookings,
  isLoading,
  loadError,
}: ReceptionDashboardProps) {
  const todayISO = useMemo(() => getCairoNow().dateISO, []);
  const tomorrowISO = useMemo(() => getTomorrowISO(todayISO), [todayISO]);

  const [dateFilter, setDateFilter] = useState<string>(todayISO);
  const [clinicFilter, setClinicFilter] = useState<ClinicId | "all">("all");
  const [doctorFilter, setDoctorFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [actionError, setActionError] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  // Walk-in / Manual booking modal state
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInClinicId, setWalkInClinicId] = useState<ClinicId>("dental");
  const [walkInDoctorId, setWalkInDoctorId] = useState<string>(
    DOCTORS.find((d) => d.clinicId === "dental")?.id ?? DOCTORS[0].id
  );
  const [walkInDateISO, setWalkInDateISO] = useState<string>("");
  const [walkInTimeSlot, setWalkInTimeSlot] = useState<string>("");
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInVisitType, setWalkInVisitType] = useState<VisitType>("كشف جديد");
  const [walkInStatus, setWalkInStatus] = useState<"مؤكد" | "قيد الانتظار">("مؤكد");
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [rescheduleDoctorId, setRescheduleDoctorId] = useState<string>("");
  const [rescheduleDateISO, setRescheduleDateISO] = useState<string>("");
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState<string>("");
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleSubmitting, setRescheduleSubmitting] = useState(false);

  const availableDoctors = useMemo(() => {
    if (clinicFilter === "all") return DOCTORS;
    return DOCTORS.filter((d) => d.clinicId === clinicFilter);
  }, [clinicFilter]);

  const dateScopedBookings = useMemo(() => {
    if (!dateFilter) return bookings;
    return bookings.filter((b) => b.dateISO === dateFilter);
  }, [bookings, dateFilter]);

  const stats = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let cancelled = 0;
    for (const b of dateScopedBookings) {
      if (b.status === "قيد الانتظار") pending++;
      else if (b.status === "مؤكد") confirmed++;
      else cancelled++;
    }
    return {
      total: dateScopedBookings.length,
      pending,
      confirmed,
      cancelled,
    };
  }, [dateScopedBookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateScopedBookings
      .filter((b) => {
        if (clinicFilter !== "all" && b.clinicId !== clinicFilter) return false;
        if (doctorFilter !== "all" && b.doctorId !== doctorFilter) return false;
        if (statusFilter !== "all" && b.status !== statusFilter) return false;
        if (q) {
          const matchesName = b.patientName.toLowerCase().includes(q);
          const matchesPhone = b.phone.includes(q);
          const matchesCode = b.bookingCode.toLowerCase().includes(q);
          if (!matchesName && !matchesPhone && !matchesCode) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.dateISO !== b.dateISO) {
          return a.dateISO.localeCompare(b.dateISO);
        }
        return a.timeSlot.localeCompare(b.timeSlot);
      });
  }, [
    dateScopedBookings,
    clinicFilter,
    doctorFilter,
    statusFilter,
    searchQuery,
  ]);

  const handleClinicChange = (value: ClinicId | "all") => {
    setClinicFilter(value);
    setDoctorFilter("all");
  };

  const handleStatusChange = async (
    booking: Booking,
    nextStatus: "مؤكد" | "ملغي"
  ) => {
    setActionError(null);
    setBusyBookingId(booking.id);
    try {
      await updateBookingStatus(booking, nextStatus);
    } catch {
      setActionError("تعذر تحديث حالة الحجز. يرجى المحاولة مرة أخرى.");
    } finally {
      setBusyBookingId(null);
    }
  };

  // Walk-in helpers
  const walkInClinicDoctors = useMemo(
    () => DOCTORS.filter((d) => d.clinicId === walkInClinicId),
    [walkInClinicId]
  );

  const walkInDayOptions = useMemo(
    () => getUpcomingWorkingDays(walkInClinicId, walkInDoctorId, todayISO, 10),
    [walkInClinicId, walkInDoctorId, todayISO]
  );

  const walkInClinicObj = useMemo(
    () => CLINICS.find((c) => c.id === walkInClinicId)!,
    [walkInClinicId]
  );

  const walkInSlots = useMemo(
    () => generateTimeSlots(walkInClinicObj.durationMinutes),
    [walkInClinicObj]
  );

  const openWalkInModal = () => {
    const defaultClinic: ClinicId =
      clinicFilter !== "all" ? clinicFilter : "dental";
    const defaultDoc =
      DOCTORS.find((d) => d.clinicId === defaultClinic)?.id ?? DOCTORS[0].id;
    const days = getUpcomingWorkingDays(defaultClinic, defaultDoc, todayISO, 10);
    setWalkInClinicId(defaultClinic);
    setWalkInDoctorId(defaultDoc);
    setWalkInDateISO(days[0]?.dateISO ?? todayISO);
    setWalkInTimeSlot("");
    setWalkInName("");
    setWalkInPhone("");
    setWalkInVisitType("كشف جديد");
    setWalkInStatus("مؤكد");
    setWalkInError(null);
    setShowWalkInModal(true);
  };

  const handleWalkInClinicChange = (nextClinic: ClinicId) => {
    const firstDoc =
      DOCTORS.find((d) => d.clinicId === nextClinic)?.id ?? DOCTORS[0].id;
    const days = getUpcomingWorkingDays(nextClinic, firstDoc, todayISO, 10);
    setWalkInClinicId(nextClinic);
    setWalkInDoctorId(firstDoc);
    setWalkInDateISO(days[0]?.dateISO ?? todayISO);
    setWalkInTimeSlot("");
    setWalkInError(null);
  };

  const handleWalkInDoctorChange = (nextDoc: string) => {
    const days = getUpcomingWorkingDays(walkInClinicId, nextDoc, todayISO, 10);
    setWalkInDoctorId(nextDoc);
    setWalkInDateISO(days[0]?.dateISO ?? todayISO);
    setWalkInTimeSlot("");
    setWalkInError(null);
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (walkInSubmitting) return;

    if (!walkInDateISO || !walkInTimeSlot) {
      setWalkInError("يرجى اختيار اليوم والموعد.");
      return;
    }

    const trimmedName = walkInName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setWalkInError("يرجى إدخال اسم المريض (من حرفين إلى 80 حرفًا).");
      return;
    }

    const phoneErr = validateEgyptianMobile(walkInPhone);
    if (phoneErr) {
      setWalkInError(phoneErr);
      return;
    }

    setWalkInSubmitting(true);
    setWalkInError(null);

    try {
      await createBookingWithSlotLock({
        clinicId: walkInClinicId,
        doctorId: walkInDoctorId,
        dateISO: walkInDateISO,
        timeSlot: walkInTimeSlot,
        patientName: trimmedName,
        phone: walkInPhone,
        visitType: walkInVisitType,
        source: "reception",
        initialStatus: walkInStatus,
        occupiedSlots: bookings,
      });
      setShowWalkInModal(false);
    } catch (err) {
      if (err instanceof SlotUnavailableError) {
        setWalkInError(err.message);
      } else {
        setWalkInError("تعذر حفظ الحجز. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setWalkInSubmitting(false);
    }
  };

  // Reschedule helpers
  const openRescheduleModal = (booking: Booking) => {
    const days = getUpcomingWorkingDays(
      booking.clinicId,
      booking.doctorId,
      todayISO,
      10
    );
    setRescheduleTarget(booking);
    setRescheduleDoctorId(booking.doctorId);
    setRescheduleDateISO(
      days.some((d) => d.dateISO === booking.dateISO)
        ? booking.dateISO
        : (days[0]?.dateISO ?? booking.dateISO)
    );
    setRescheduleTimeSlot("");
    setRescheduleError(null);
  };

  const rescheduleClinicDoctors = useMemo(() => {
    if (!rescheduleTarget) return [];
    return DOCTORS.filter((d) => d.clinicId === rescheduleTarget.clinicId);
  }, [rescheduleTarget]);

  const rescheduleDayOptions = useMemo(() => {
    if (!rescheduleTarget || !rescheduleDoctorId) return [];
    return getUpcomingWorkingDays(
      rescheduleTarget.clinicId,
      rescheduleDoctorId,
      todayISO,
      10
    );
  }, [rescheduleTarget, rescheduleDoctorId, todayISO]);

  const rescheduleSlots = useMemo(() => {
    if (!rescheduleTarget) return [];
    const clinic = CLINICS.find((c) => c.id === rescheduleTarget.clinicId);
    return generateTimeSlots(clinic?.durationMinutes ?? 30);
  }, [rescheduleTarget]);

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || rescheduleSubmitting) return;

    if (!rescheduleDoctorId || !rescheduleDateISO || !rescheduleTimeSlot) {
      setRescheduleError("يرجى اختيار الطبيب واليوم والموعد الجديد.");
      return;
    }

    setRescheduleSubmitting(true);
    setRescheduleError(null);

    try {
      await rescheduleBooking(rescheduleTarget, {
        doctorId: rescheduleDoctorId,
        dateISO: rescheduleDateISO,
        timeSlot: rescheduleTimeSlot,
      });
      setRescheduleTarget(null);
    } catch (err) {
      if (err instanceof SlotUnavailableError) {
        setRescheduleError(err.message);
      } else {
        setRescheduleError("تعذر تعديل الموعد. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setRescheduleSubmitting(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* Header & Walk-in button */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              جدول المواعيد (لوحة الاستقبال)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              مزامنة فورية — إلغاء أي موعد يتيح الوقت للحجز أونلاين فورًا
            </p>
          </div>

          <button
            type="button"
            onClick={openWalkInModal}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#2E7D6B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#246355] sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>حجز يدوي (حضور / تليفون)</span>
          </button>
        </div>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
            <div className="text-[11px] text-slate-500">الإجمالي</div>
            <div className="text-lg font-bold text-slate-900">{stats.total}</div>
          </div>
          <div className="rounded-xl border border-[#2E7D6B]/20 bg-[#E8F5F1]/60 px-3 py-2">
            <div className="text-[11px] text-[#2E7D6B]">مؤكد</div>
            <div className="text-lg font-bold text-[#2E7D6B]">
              {stats.confirmed}
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
            <div className="text-[11px] text-amber-700">قيد الانتظار</div>
            <div className="text-lg font-bold text-amber-700">
              {stats.pending}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-100/70 px-3 py-2">
            <div className="text-[11px] text-slate-500">ملغي</div>
            <div className="text-lg font-bold text-slate-600">
              {stats.cancelled}
            </div>
          </div>
        </div>

        {/* Date quick toggles + filters */}
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDateFilter(todayISO)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                dateFilter === todayISO
                  ? "bg-[#2E7D6B] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => setDateFilter(tomorrowISO)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                dateFilter === tomorrowISO
                  ? "bg-[#2E7D6B] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              غدًا
            </button>
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                dateFilter === ""
                  ? "bg-[#2E7D6B] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              كل الأيام
            </button>
            <input
              type="date"
              aria-label="تاريخ محدد"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-[#2E7D6B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="بحث بالاسم أو الموبايل أو كود الحجز"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم / الموبايل / الكود"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#2E7D6B] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="relative">
              <Filter className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#2E7D6B]" />
              <select
                aria-label="تصفية حسب العيادة"
                value={clinicFilter}
                onChange={(e) =>
                  handleClinicChange(e.target.value as ClinicId | "all")
                }
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-3 text-xs text-slate-800 focus:border-[#2E7D6B] focus:outline-none sm:text-sm"
              >
                <option value="all">كل العيادات</option>
                {CLINICS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <User className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#2E7D6B]" />
              <select
                aria-label="تصفية حسب الدكتور"
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-3 text-xs text-slate-800 focus:border-[#2E7D6B] focus:outline-none sm:text-sm"
              >
                <option value="all">كل الأطباء</option>
                {availableDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="تصفية حسب الحالة"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as BookingStatus | "all")
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2E7D6B] focus:outline-none sm:text-sm"
            >
              <option value="all">كل الحالات</option>
              <option value="قيد الانتظار">قيد الانتظار</option>
              <option value="مؤكد">مؤكد</option>
              <option value="ملغي">ملغي</option>
            </select>
          </div>
        </div>
      </div>

      {(loadError || actionError) && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError ?? actionError}</span>
        </div>
      )}

      {/* Appointments List */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#2E7D6B]" />
          <span>جاري تحميل جدول المواعيد...</span>
        </div>
      ) : filteredBookings.length === 0 ? (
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
            const isBusy = busyBookingId === booking.id;

            const reminderUrl = buildWhatsAppReminderUrl({
              bookingCode: booking.bookingCode,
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
                    <span
                      dir="ltr"
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                    >
                      {booking.bookingCode}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {booking.source === "reception" ? "استقبال" : "أونلاين"}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_BADGES[booking.status]
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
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
                  {booking.status === "قيد الانتظار" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(booking, "مؤكد")}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#2E7D6B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#246355] disabled:opacity-60"
                    >
                      <Check className="h-3.5 w-3.5" />
                      تأكيد
                    </button>
                  )}

                  {booking.status !== "ملغي" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(booking, "ملغي")}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                    >
                      <X className="h-3.5 w-3.5" />
                      إلغاء
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openRescheduleModal(booking)}
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    تعديل الموعد
                  </button>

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

      {/* Walk-in Booking Modal */}
      {showWalkInModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إضافة حجز يدوي"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                إضافة حجز يدوي (حضور / تليفون)
              </h3>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWalkInSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    العيادة
                  </label>
                  <select
                    value={walkInClinicId}
                    onChange={(e) =>
                      handleWalkInClinicChange(e.target.value as ClinicId)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                  >
                    {CLINICS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameAr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    الدكتور
                  </label>
                  <select
                    value={walkInDoctorId}
                    onChange={(e) => handleWalkInDoctorChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                  >
                    {walkInClinicDoctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  اليوم
                </label>
                <select
                  value={walkInDateISO}
                  onChange={(e) => {
                    setWalkInDateISO(e.target.value);
                    setWalkInTimeSlot("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                >
                  {walkInDayOptions.map((day) => (
                    <option key={day.dateISO} value={day.dateISO}>
                      {day.labelAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  الموعد المتاح
                </label>
                <div className="grid max-h-40 grid-cols-4 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {walkInSlots.map((slot) => {
                    const taken = isDoctorBooked(
                      bookings,
                      walkInDoctorId,
                      walkInDateISO,
                      slot
                    );
                    const selected = walkInTimeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={taken}
                        onClick={() => setWalkInTimeSlot(slot)}
                        className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold ${
                          taken
                            ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                            : selected
                            ? "border-[#2E7D6B] bg-[#2E7D6B] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-[#E8F5F1]"
                        }`}
                      >
                        {formatTimeSlotAr(slot)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    اسم المريض
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    placeholder="الاسم ثلاثي"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    رقم الموبايل
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={11}
                    required
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-left text-sm focus:border-[#2E7D6B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    نوع الزيارة
                  </label>
                  <select
                    value={walkInVisitType}
                    onChange={(e) =>
                      setWalkInVisitType(e.target.value as VisitType)
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                  >
                    <option value="كشف جديد">كشف جديد</option>
                    <option value="متابعة">متابعة</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    الحالة
                  </label>
                  <select
                    value={walkInStatus}
                    onChange={(e) =>
                      setWalkInStatus(
                        e.target.value as "مؤكد" | "قيد الانتظار"
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                  >
                    <option value="مؤكد">مؤكد</option>
                    <option value="قيد الانتظار">قيد الانتظار</option>
                  </select>
                </div>
              </div>

              {walkInError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {walkInError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={walkInSubmitting}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E7D6B] px-4 py-2 text-sm font-bold text-white hover:bg-[#246355] disabled:opacity-70"
                >
                  {walkInSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>حفظ الحجز</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعديل موعد الحجز"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  تعديل الموعد ({rescheduleTarget.patientName})
                </h3>
                <p className="text-xs text-slate-500">
                  كود الحجز: {rescheduleTarget.bookingCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  الدكتور
                </label>
                <select
                  value={rescheduleDoctorId}
                  onChange={(e) => {
                    const nextDoc = e.target.value;
                    const days = getUpcomingWorkingDays(
                      rescheduleTarget.clinicId,
                      nextDoc,
                      todayISO,
                      10
                    );
                    setRescheduleDoctorId(nextDoc);
                    setRescheduleDateISO(days[0]?.dateISO ?? todayISO);
                    setRescheduleTimeSlot("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                >
                  {rescheduleClinicDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  اليوم الجديد
                </label>
                <select
                  value={rescheduleDateISO}
                  onChange={(e) => {
                    setRescheduleDateISO(e.target.value);
                    setRescheduleTimeSlot("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#2E7D6B] focus:outline-none"
                >
                  {rescheduleDayOptions.map((day) => (
                    <option key={day.dateISO} value={day.dateISO}>
                      {day.labelAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  الموعد الجديد
                </label>
                <div className="grid max-h-44 grid-cols-4 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2">
                  {rescheduleSlots.map((slot) => {
                    const taken = isDoctorBooked(
                      bookings,
                      rescheduleDoctorId,
                      rescheduleDateISO,
                      slot
                    );
                    const selected = rescheduleTimeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={taken}
                        onClick={() => setRescheduleTimeSlot(slot)}
                        className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold ${
                          taken
                            ? "cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400 line-through"
                            : selected
                            ? "border-[#2E7D6B] bg-[#2E7D6B] text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-[#E8F5F1]"
                        }`}
                      >
                        {formatTimeSlotAr(slot)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {rescheduleError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {rescheduleError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={rescheduleSubmitting}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E7D6B] px-4 py-2 text-sm font-bold text-white hover:bg-[#246355] disabled:opacity-70"
                >
                  {rescheduleSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>تأكيد التعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
