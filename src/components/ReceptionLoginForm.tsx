"use client";

import { FirebaseError } from "firebase/app";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AlertCircle, Loader2, Lock, Mail } from "lucide-react";
import { useState } from "react";
import { getFirebaseAuth } from "@/lib/firebase/client";

function mapAuthError(err: unknown): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-email":
        return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
      case "auth/user-disabled":
        return "تم تعطيل هذا الحساب. يرجى مراجعة إدارة المركز.";
      case "auth/too-many-requests":
        return "محاولات دخول متكررة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.";
      case "auth/network-request-failed":
        return "تعذر الاتصال بالإنترنت. يرجى التحقق من الشبكة.";
      default:
        return "تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.";
    }
  }
  return "حدث خطأ غير متوقع أثناء تسجيل الدخول.";
}

export function ReceptionLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5F1] text-[#2E7D6B]">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-slate-900">
          تسجيل دخول الاستقبال
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          هذه اللوحة مخصصة لموظفي استقبال مركز الشفاء الطبي فقط لحماية خصوصية المرضى.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="staff-email"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            البريد الإلكتروني للموظف
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="staff-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="reception@shifa-clinic.com"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-3.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E7D6B] focus:outline-none focus:ring-2 focus:ring-[#2E7D6B]/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="staff-password"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            كلمة المرور
          </label>
          <input
            id="staff-password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E7D6B] focus:outline-none focus:ring-2 focus:ring-[#2E7D6B]/20"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D6B] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#246355] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>جاري التحقق...</span>
            </>
          ) : (
            <span>دخول لوحة الاستقبال</span>
          )}
        </button>
      </form>
    </section>
  );
}
