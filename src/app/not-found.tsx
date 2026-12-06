import Link from "next/link";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50">
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 text-center">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <p className="text-sm font-bold text-[#2E7D6B]">404</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            الصفحة غير موجودة
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            الرابط المطلوب غير متاح. يمكنك العودة لصفحة حجز المواعيد.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2E7D6B] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#246355]"
          >
            العودة لصفحة الحجز
          </Link>
        </div>
      </main>
    </div>
  );
}
