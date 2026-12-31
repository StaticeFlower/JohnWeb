import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { MobileBookingPageView } from "@/features/booking/components/MobileBookingPageView";

export const metadata: Metadata = {
  title: "จองล่วงหน้า & ชำระ PromptPay — John Hub",
  description:
    "เลือกแพ็กเกจระยะเวลาจอด ป้ายทะเบียนรถสำหรับกล้อง LPR และสแกนชำระผ่าน Thai QR PromptPay ฟรีค่าธรรมเนียมการจอง",
};

function BookLotRouteFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดหน้าจองที่จอดรถ"
      className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6"
    >
      <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-slate-200" />
        <div className="grid grid-cols-3 gap-2">
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
        </div>
        <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        <div className="h-11 animate-pulse rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}

async function BookLotParamsResolver({
  params,
}: {
  params: Promise<{ lotId: string }>;
}) {
  const { lotId } = await params;
  return <MobileBookingPageView lotId={lotId} />;
}

export default function BookLotPage({
  params,
}: {
  params: Promise<{ lotId: string }>;
}) {
  return (
    <AppShell mainClassName="w-full min-w-0 max-w-full overflow-x-hidden">
      <Suspense fallback={<BookLotRouteFallback />}>
        <BookLotParamsResolver params={params} />
      </Suspense>
    </AppShell>
  );
}
