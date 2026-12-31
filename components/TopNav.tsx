"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  CarFront,
  LogIn,
  MapPin,
  UserCircle2,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useActiveBookingCount } from "@/features/account/hooks/useActiveBookingCount";
import { useSession } from "@/features/auth/hooks/useSession";
import { formatThaiPhoneDisplay } from "@/features/auth/schemas";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";

interface NavItem {
  href: string;
  label: string;
  icon: typeof MapPin;
  showActiveBookingsBadge?: boolean;
}

const DESKTOP_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "ค้นหาที่จอด", icon: MapPin },
  {
    href: "/bookings",
    label: "การจองของฉัน",
    icon: CalendarClock,
    showActiveBookingsBadge: true,
  },
  {
    href: "/vehicles",
    label: "รถของฉัน",
    icon: CarFront,
  },
  { href: "/account", label: "บัญชีของฉัน", icon: UserCircle2 },
];

function DesktopNavLinksInner() {
  const pathname = usePathname();
  const activeBookingCount = useActiveBookingCount(pathname);

  return (
    <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-1">
      {DESKTOP_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 ${
              isActive
                ? "bg-[#EFF6FF] text-[#1D4ED8] font-semibold"
                : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F294A]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
            {item.showActiveBookingsBadge && activeBookingCount > 0 ? (
              <span
                aria-label={`มีการจองที่กำลังใช้งาน ${activeBookingCount} รายการ`}
                className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#1D4ED8] px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums text-white"
              >
                {activeBookingCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNavLinksFallback() {
  return (
    <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-1">
      {DESKTOP_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-[#475569]"
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function TopNav() {
  const { user, isLoading } = useSession();
  const { defaultVehicle } = useVehicles();

  const displayIdentity = user
    ? defaultVehicle?.plateNumber ||
      user.fullName?.trim() ||
      formatThaiPhoneDisplay(user.phoneNumber)
    : null;

  return (
    <header className="sticky top-0 z-40 h-[72px] w-full border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm print:hidden">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-6">
        <Link
          href="/"
          className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          aria-label="John Hub หน้าแรกค้นหาที่จอด"
        >
          <BrandLogo showBadge />
        </Link>

        <Suspense fallback={<DesktopNavLinksFallback />}>
          <DesktopNavLinksInner />
        </Suspense>

        <div className="flex items-center gap-2 shrink-0">
          {isLoading ? (
            <div
              className="h-9 w-28 animate-pulse rounded-full bg-slate-100"
              aria-hidden="true"
            />
          ) : user ? (
            <Link
              href="/account"
              className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm font-medium text-[#0F294A] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              aria-label={`บัญชีของฉัน ${displayIdentity}`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#1D4ED8]"
                aria-hidden="true"
              />
              <span className="max-w-[150px] truncate">{displayIdentity}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>เข้าสู่ระบบ</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
