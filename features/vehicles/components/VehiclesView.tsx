"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CarFront,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useSession } from "@/features/auth/hooks/useSession";
import { useVehicles } from "../hooks/useVehicles";
import { AddVehicleForm } from "./AddVehicleForm";
import { LprAccuracyTipsCard } from "./LprAccuracyTipsCard";
import { ThaiLicensePlateCard } from "./ThaiLicensePlateCard";

function VehiclesSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดข้อมูลรถของฉัน"
      className="space-y-6"
    >
      <div className="h-9 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-44 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
        <div className="h-[460px] animate-pulse rounded-2xl border border-[#E2E8F0] bg-white lg:col-span-5" />
      </div>
    </div>
  );
}

export function VehiclesView() {
  const { user, isLoading: isSessionLoading } = useSession();
  const {
    vehicles,
    maxVehicles,
    isLoading: isVehiclesLoading,
    error,
    refreshVehicles,
    addVehicle,
    updateVehicle,
    setDefaultVehicle,
    removeVehicle,
  } = useVehicles();

  if (isSessionLoading) {
    return <VehiclesSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-4 sm:py-8">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <CarFront className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="mt-5 space-y-2 text-center">
            <h1 className="text-2xl font-bold text-[#0F294A]">
              รถของฉัน (ป้ายทะเบียน LPR)
            </h1>
            <p className="text-sm leading-relaxed text-[#475569]">
              เข้าสู่ระบบด้วยเบอร์มือถือไทย (SMS OTP) เพื่อบันทึกป้ายทะเบียนรถสูงสุด
              5 คัน และซิงก์สิทธิ์เข้าออกไม้กั้นอัตโนมัติผ่านกล้อง LPR
              เดิมของลานจอด
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login?next=/vehicles"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <span>เข้าสู่ระบบเพื่อจัดการป้ายทะเบียน</span>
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
                <Camera className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>เปิดไม้กั้นไร้บัตรด้วย LPR</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                จัดรูปแบบป้ายทะเบียนไทยและจังหวัดครบ 77 จังหวัดให้ตรงกับกล้องอ่านป้าย
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-3.5 text-left">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F294A]">
                <ShieldCheck
                  className="h-4 w-4 text-[#059669]"
                  aria-hidden="true"
                />
                <span>ตั้งรถคันหลักจองได้ใน 1 คลิก</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                ไม่ต้องพิมพ์เลขทะเบียนซ้ำทุกครั้ง สลับคันหลักได้ทันทีทุกเมื่อ
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F294A]">
              รถของฉัน
            </h1>
            <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold tabular-nums text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
              {vehicles.length}/{maxVehicles} คัน
            </span>
          </div>
          <p className="text-sm text-[#475569]">
            จัดการป้ายทะเบียนรถไทยและเลือกรถคันหลักสำหรับเปิดไม้กั้นอัตโนมัติด้วยกล้อง
            LPR
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
        >
          <span>กลับไปค้นหาลานจอดว่าง</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm font-medium text-[#B91C1C]">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshVehicles()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ลองโหลดใหม่</span>
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left / Top column: Saved Vehicle Cards + LPR Accuracy Tips */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {isVehiclesLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="กำลังโหลดรายการป้ายทะเบียน"
              className="space-y-4"
            >
              <div className="h-40 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
              <div className="h-40 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
            </div>
          ) : vehicles.length === 0 ? (
            <section
              role="status"
              className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
                <CarFront className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#0F294A]">
                ยังไม่มีป้ายทะเบียนรถที่บันทึกไว้
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
                เพิ่มป้ายทะเบียนรถคันแรกของคุณในแบบฟอร์มเพื่อตั้งเป็นรถคันหลักและพร้อมซิงก์สิทธิ์เข้าออกไม้กั้นกับกล้อง
                LPR
              </p>
            </section>
          ) : (
            <section aria-label="รายการป้ายทะเบียนรถที่บันทึกไว้" className="space-y-4">
              {vehicles.map((vehicle) => (
                <ThaiLicensePlateCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  onSetDefault={setDefaultVehicle}
                  onUpdate={updateVehicle}
                  onRemove={removeVehicle}
                />
              ))}
            </section>
          )}

          <LprAccuracyTipsCard />
        </div>

        {/* Right / Bottom column: Add Vehicle Form */}
        <div className="min-w-0 lg:sticky lg:top-[96px] lg:col-span-5">
          <AddVehicleForm
            currentCount={vehicles.length}
            maxVehicles={maxVehicles}
            onAddVehicle={addVehicle}
          />
        </div>
      </div>
    </div>
  );
}
