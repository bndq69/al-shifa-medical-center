"use client";

import { Clock, MapPin, Plus } from "lucide-react";
import { ReactNode } from "react";
import { CLINIC_LOCATION } from "@/data/clinicData";

interface HeaderProps {
  subtitle?: string;
  rightSlot?: ReactNode;
}

export function Header({ subtitle, rightSlot }: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2E7D6B] text-white shadow-xs"
              aria-hidden="true"
            >
              <Plus className="h-6 w-6 stroke-[2.75]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  مركز الشفاء الطبي
                </h1>
                {subtitle && (
                  <span className="rounded-full bg-[#E8F5F1] px-2.5 py-0.5 text-xs font-semibold text-[#2E7D6B]">
                    {subtitle}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <a
                  href={CLINIC_LOCATION.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 whitespace-nowrap hover:text-[#2E7D6B] hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2E7D6B]" />
                  <span>{CLINIC_LOCATION.cityAr}</span>
                </a>
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#2E7D6B]" />
                  <span>السبت – الخميس: 10 ص – 10 م</span>
                </span>
                <span className="whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  الجمعة إجازة
                </span>
              </div>
            </div>
          </div>

          {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
        </div>
      </div>
    </header>
  );
}
