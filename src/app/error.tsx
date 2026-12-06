"use client";

import { Header } from "@/components/Header";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 text-center">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            حدث خطأ غير متوقع
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            نعتذر عن هذا العطل المؤقت. يرجى المحاولة مرة أخرى.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2E7D6B] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#246355]"
          >
            إعادة المحاولة
          </button>
        </div>
      </main>
    </div>
  );
}
