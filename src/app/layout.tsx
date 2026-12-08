import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "مركز الشفاء الطبي | حجز المواعيد",
  description:
    "احجز موعد الكشف أونلاين في عيادات مركز الشفاء الطبي — بورسعيد، حي الشرق (أسنان، جلدية، أطفال، نساء وتوليد، عظام).",
  openGraph: {
    title: "مركز الشفاء الطبي | حجز المواعيد",
    description:
      "حجز مواعيد الكشف بسهولة في مركز الشفاء الطبي — بورسعيد، حي الشرق.",
    locale: "ar_EG",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
