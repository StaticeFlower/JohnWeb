"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarClock, CarFront, MapPin, UserCircle2 } from "lucide-react";
import { useActiveBookingCount } from "@/features/account/hooks/useActiveBookingCount";

interface MobileTabItem {
  href: string;
  label: string;
  icon: typeof MapPin;
  showActiveBookingsBadge?: boolean;
}

const MOBILE_TABS: MobileTabItem[] = [
  { href: "/", label: "ค้นหา", icon: MapPin },
  {
    href: "/bookings",
    label: "การจอง",
    icon: CalendarClock,
    showActiveBookingsBadge: true,
  },
  {
    href: "/vehicles",
    label: "รถของฉัน",
    icon: CarFront,
  },
  { href: "/account", label: "บัญชี", icon: UserCircle2 },
];

function MobileBottomNavInner() {
  const pathname = usePathname();
  const activeBookingCount = useActiveBookingCount(pathname);

  return (
    <div className="grid h-full grid-cols-4">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive =
          tab.href === "/"
            ? pathname === "/"
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
              isActive
                ? "text-[#1D4ED8] font-semibold"
                : "text-[#64748B] hover:text-[#0F294A]"
            }`}
          >
            {isActive ? (
              <span
                className="absolute top-0 h-0.5 w-8 rounded-full bg-[#1D4ED8]"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative inline-flex items-center justify-center">
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {tab.showActiveBookingsBadge && activeBookingCount > 0 ? (
                <span
                  aria-label={`มีการจองที่กำลังใช้งาน ${activeBookingCount} รายการ`}
                  className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1D4ED8] px-1 text-[10px] font-bold leading-none tabular-nums text-white ring-2 ring-white"
                >
                  {activeBookingCount}
                </span>
              ) : null}
            </span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function MobileBottomNavFallback() {
  return (
    <div className="grid h-full grid-cols-4">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#64748B]"
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function MobileBottomNav() {
  return (
    <nav
      aria-label="เมนูหลักด้านล่าง"
      className="fixed inset-x-0 bottom-0 z-40 h-[62px] border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm md:hidden print:hidden"
    >
      <Suspense fallback={<MobileBottomNavFallback />}>
        <MobileBottomNavInner />
      </Suspense>
    </nav>
  );
}
