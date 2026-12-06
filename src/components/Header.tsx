"use client";

import { CalendarCheck, ClipboardList, Clock, MapPin, Plus } from "lucide-react";

export type AppMode = "patient" | "reception";

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  activeBookingsCount: number;
}

export function Header({
  mode,
  onModeChange,
  activeBookingsCount,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2E7D6B] text-white shadow-xs"
              aria-hidden="true"
            >
              <Plus className="h-6 w-6 stroke-[2.75]" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                مركز الشفاء الطبي
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#2E7D6B]" />
                  بورسعيد - حي الشرق
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#2E7D6B]" />
                  السبت إلى الخميس: 10 صباحاً – 10 مساءً | الجمعة: إجازة
                </span>
              </div>
            </div>
          </div>
        </div>

        <nav
          aria-label="تبديل وضع العرض"
          className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#E8F5F1] p-1"
        >
          <button
            type="button"
            onClick={() => onModeChange("patient")}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === "patient"
                ? "bg-[#2E7D6B] text-white shadow-xs"
                : "text-slate-700 hover:bg-white/60"
            }`}
          >
            <CalendarCheck className="h-4 w-4 shrink-0" />
            <span>حجز موعد (للمرضى)</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange("reception")}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === "reception"
                ? "bg-[#2E7D6B] text-white shadow-xs"
                : "text-slate-700 hover:bg-white/60"
            }`}
          >
            <ClipboardList className="h-4 w-4 shrink-0" />
            <span>لوحة الاستقبال</span>
            {activeBookingsCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  mode === "reception"
                    ? "bg-white/20 text-white"
                    : "bg-[#2E7D6B]/15 text-[#2E7D6B]"
                }`}
              >
                {activeBookingsCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
