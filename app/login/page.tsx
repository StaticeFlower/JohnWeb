import { Suspense } from "react";
import type { Metadata } from "next";
import {
  LoginBrandPanel,
  MobileLoginHero,
} from "@/features/auth/components/LoginBrandPanel";
import { OtpLoginCard } from "@/features/auth/components/OtpLoginCard";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบด้วยเบอร์โทร (OTP) — John Hub",
  description:
    "ยืนยันตัวตนด้วยเบอร์มือถือไทยและรหัส SMS OTP 6 หลัก หรือเข้าดูแผนที่ลานจอดรถว่างได้ทันทีโดยไม่ต้องล็อกอิน",
};

function OtpLoginCardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดแบบฟอร์มเข้าสู่ระบบ"
      className="w-full max-w-[440px] space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm"
    >
      <div className="h-6 w-44 animate-pulse rounded-full bg-slate-100" />
      <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-100" />
      <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
      <div className="h-12 w-full animate-pulse rounded-xl bg-slate-100" />
      <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:grid lg:grid-cols-12">
      <LoginBrandPanel />

      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-6 sm:px-6 lg:col-span-7 lg:py-12">
        <div className="flex w-full max-w-[440px] flex-col gap-5">
          <MobileLoginHero />
          <Suspense fallback={<OtpLoginCardSkeleton />}>
            <OtpLoginCard />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
