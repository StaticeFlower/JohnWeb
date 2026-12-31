import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { VehiclesView } from "@/features/vehicles/components/VehiclesView";

export const metadata: Metadata = {
  title: "รถของฉัน (จัดการป้ายทะเบียน LPR) — John Hub",
  description:
    "บันทึกและจัดการป้ายทะเบียนรถไทยสูงสุด 5 คัน ตั้งรถคันหลักสำหรับเปิดไม้กั้นอัตโนมัติด้วยกล้อง LPR",
};

export default function VehiclesPage() {
  return (
    <AppShell mainClassName="w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="mx-auto w-full min-w-0 max-w-[1200px] px-4 py-6 sm:px-6 lg:py-8">
        <VehiclesView />
      </div>
    </AppShell>
  );
}
