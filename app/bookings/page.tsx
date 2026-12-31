import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { BookingsIndexView } from "@/features/booking/components/BookingsIndexView";

export const metadata: Metadata = {
  title: "การจองของฉัน (บัตรผ่าน LPR อัตโนมัติ) — John Hub",
  description:
    "ตรวจสอบบัตรผ่าน LPR ที่กำลังใช้งาน ดูสถานะซิงก์กล้องหน้าลาน ต่อเวลาจอด และประวัติการจอดรถล่าสุด",
};

export default function BookingsPage() {
  return (
    <AppShell mainClassName="w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="mx-auto w-full min-w-0 max-w-[1160px] px-4 py-6 sm:px-6 lg:py-8">
        <BookingsIndexView />
      </div>
    </AppShell>
  );
}
