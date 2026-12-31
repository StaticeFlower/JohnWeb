import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { ActiveLprPassView } from "@/features/booking/components/ActiveLprPassView";

export const metadata: Metadata = {
  title: "บัตรผ่าน LPR อัตโนมัติ — John Hub",
  description:
    "บัตรผ่านเข้าออกไม้กั้นไร้บัตรด้วยกล้องอ่านป้ายทะเบียน LPR พร้อม Backup QR ต่อเวลาจอด และใบเสร็จรับเงินอิเล็กทรอนิกส์",
};

function BookingPassRouteFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังเปิดหน้าบัตรผ่าน LPR"
      className="space-y-5"
    >
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="h-52 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-36 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
        <div className="space-y-5 lg:col-span-5">
          <div className="h-48 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}

async function BookingPassParamsResolver({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ActiveLprPassView bookingId={id} />;
}

export default function BookingPassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell mainClassName="w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="mx-auto w-full min-w-0 max-w-[1160px] px-4 py-5 sm:px-6 lg:py-8">
        <Suspense fallback={<BookingPassRouteFallback />}>
          <BookingPassParamsResolver params={params} />
        </Suspense>
      </div>
    </AppShell>
  );
}
