import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { AccountPageView } from "@/features/account/components/AccountPageView";

export const metadata: Metadata = {
  title: "บัญชีของฉัน & ประวัติการจอด — John Hub",
  description:
    "จัดการโปรไฟล์ การแจ้งเตือน SMS และหน้าเว็บ ดูสถิติการจอด ประวัติการจอง และใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt)",
};

export default function AccountPage() {
  return (
    <AppShell mainClassName="w-full min-w-0 max-w-full overflow-x-hidden">
      <div className="mx-auto w-full min-w-0 max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
        <AccountPageView />
      </div>
    </AppShell>
  );
}
