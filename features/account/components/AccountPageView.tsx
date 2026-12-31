"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CarFront,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";
import { ProfileCard } from "@/features/auth/components/ProfileCard";
import { useSession } from "@/features/auth/hooks/useSession";
import { ThaiLicensePlateVisual } from "@/features/vehicles/components/ThaiLicensePlateVisual";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import { getVehicleTypeLabel } from "@/features/vehicles/schemas";
import { BookingHistoryList } from "./BookingHistoryList";
import { NotificationTogglesCard } from "./NotificationTogglesCard";
import { ParkingStatsStrip } from "./ParkingStatsStrip";
import { PaymentMethodCard } from "./PaymentMethodCard";

function AccountPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดข้อมูลบัญชี"
      className="space-y-6"
    >
      <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
        <div className="space-y-5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
            <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
            <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          </div>
          <div className="h-72 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}

export function AccountPageView() {
  const { user, isLoading, setSessionUser, logout } = useSession();
  const {
    vehicles,
    defaultVehicle,
    maxVehicles,
    isLoading: isVehiclesLoading,
  } = useVehicles();
  const [signedOutBanner, setSignedOutBanner] = useState(false);

  const handleLogout = async () => {
    await logout();
    setSignedOutBanner(true);
  };

  if (isLoading) {
    return <AccountPageSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-4 sm:py-8">
        {signedOutBanner ? (
          <div
            role="status"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#065F46]"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[#059669]"
              aria-hidden="true"
            />
            <span>ออกจากระบบเรียบร้อยแล้ว</span>
          </div>
        ) : null}

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <Smartphone className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="mt-5 space-y-2 text-center">
            <h1 className="text-2xl font-bold text-[#0F294A]">บัญชีของฉัน</h1>
            <p className="text-sm leading-relaxed text-[#475569]">
              เข้าสู่ระบบด้วยเบอร์โทรศัพท์มือถือไทย (SMS OTP) เพื่อจัดการโปรไฟล์
              ตั้งค่าแจ้งเตือน ดูสถิติการจอด ประวัติการจอง และใบเสร็จ
              e-Receipt
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login?next=/account"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <span>เข้าสู่ระบบด้วยเบอร์มือถือ (OTP)</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              ดูแผนที่ลานจอดว่างก่อน
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-6 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F294A]">
                <ShieldCheck
                  className="h-4 w-4 text-[#059669]"
                  aria-hidden="true"
                />
                <span>ไม่บังคับล็อกอินเพื่อดูแผนที่</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                คุณสามารถเช็กช่องว่างและราคาในย่านสีลม–สาทรได้ทันทีในโหมดผู้เยี่ยมชม
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F294A]">
                <Bell className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>ยืนยันเร็วใน 30 วินาที</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                ใช้เบอร์มือถือไทยรับรหัส OTP 6 หลัก ไม่ต้องจำรหัสผ่าน
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F294A]">
            บัญชีของฉัน &amp; ประวัติการจอด
          </h1>
          <p className="text-sm text-[#475569]">
            จัดการข้อมูลส่วนตัว การแจ้งเตือน SMS &amp; เว็บ สถิติการจอด
            และใบเสร็จ e-Receipt
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
        >
          <span>กลับไปค้นหาที่จอดรถว่าง</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left column: Profile + Notification Toggles + Live Default Vehicle */}
        <div className="min-w-0 space-y-5 lg:col-span-5 print:hidden">
          <ProfileCard
            user={user}
            onProfileUpdated={setSessionUser}
            onLogout={handleLogout}
          />

          <NotificationTogglesCard />

          <section
            aria-labelledby="account-default-vehicle-heading"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                  <CarFront className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="account-default-vehicle-heading"
                    className="text-base font-bold text-[#0F294A]"
                  >
                    รถคันหลักสำหรับกล้อง LPR
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    ซิงก์สิทธิ์เข้า-ออกไม้กั้นอัตโนมัติ
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
                {vehicles.length}/{maxVehicles} คัน
              </span>
            </div>

            {isVehiclesLoading ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="กำลังโหลดข้อมูลรถคันหลัก"
                className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100"
              />
            ) : defaultVehicle ? (
              <div className="mt-4 space-y-3.5">
                <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center">
                  <div className="self-start">
                    <ThaiLicensePlateVisual
                      plateNumber={defaultVehicle.plateNumber}
                      province={defaultVehicle.province}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                      <Star
                        className="h-3 w-3 fill-[#1D4ED8] text-[#1D4ED8]"
                        aria-hidden="true"
                      />
                      <span>รถคันหลัก (Default)</span>
                    </span>
                    <p className="text-xs font-semibold text-[#0F294A]">
                      {getVehicleTypeLabel(defaultVehicle.vehicleType)}
                    </p>
                    <p className="truncate text-xs text-[#64748B]">
                      {defaultVehicle.modelColor?.trim() ||
                        "พร้อมซิงก์สิทธิ์ LPR อัตโนมัติ"}
                    </p>
                  </div>
                </div>

                <Link
                  href="/vehicles"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <span>จัดการรถของฉัน ({vehicles.length} คัน)</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-3 text-xs leading-relaxed text-[#475569]">
                  คุณยังไม่ได้บันทึกป้ายทะเบียนรถ เพิ่มรถคันแรกเพื่อเปิดใช้งานการซิงก์สิทธิ์เข้าออกไม้กั้นด้วยกล้อง
                  LPR
                </p>
                <Link
                  href="/vehicles"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>เพิ่มป้ายทะเบียนรถคันแรก</span>
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Right / Main column: KPI Stats + Booking History + Payment Method */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <div className="print:hidden">
            <ParkingStatsStrip />
          </div>

          <BookingHistoryList />

          <div className="print:hidden">
            <PaymentMethodCard />
          </div>
        </div>
      </div>
    </div>
  );
}
