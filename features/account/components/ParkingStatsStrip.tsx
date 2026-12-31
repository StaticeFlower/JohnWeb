"use client";

import { useEffect, useState } from "react";
import { CalendarCheck2, Clock, Info, PiggyBank } from "lucide-react";
import { notificationsHistoryApi } from "@/lib/api-client";
import type { ParkingSummary } from "@/lib/types";

export function ParkingStatsStrip() {
  const [summary, setSummary] = useState<ParkingSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showBenchmarkInfo, setShowBenchmarkInfo] = useState(false);

  useEffect(() => {
    let active = true;
    notificationsHistoryApi
      .getParkingSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {
        if (active) {
          setSummary({
            totalBookings: 0,
            estimatedFeeSavedThb: 0,
            totalHoursParked: 0,
            benchmarkBookingFeeThb: 30,
          });
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="กำลังโหลดสถิติการจอดรถ"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
      >
        <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  const totalBookings = summary?.totalBookings ?? 0;
  const estimatedFeeSavedThb = summary?.estimatedFeeSavedThb ?? 0;
  const totalHoursParked = summary?.totalHoursParked ?? 0;
  const benchmarkFee = summary?.benchmarkBookingFeeThb ?? 30;

  return (
    <section aria-label="สถิติการจอดรถสะสม" className="space-y-2.5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {/* KPI 1: Total Bookings */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">
              การจองทั้งหมด
            </span>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-[#0F294A]">
            {totalBookings.toLocaleString("th-TH")}{" "}
            <span className="text-sm font-semibold text-[#475569]">ครั้ง</span>
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            นับเฉพาะรายการที่ชำระสำเร็จ
          </p>
        </div>

        {/* KPI 2: Booking Fee Saved */}
        <div className="relative rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-[#065F46]">
              ค่าธรรมเนียมจองที่ประหยัดได้
            </span>
            <button
              type="button"
              onClick={() => setShowBenchmarkInfo((prev) => !prev)}
              aria-expanded={showBenchmarkInfo}
              aria-label="วิธีคำนวณค่าธรรมเนียมจองที่ประหยัดได้"
              title={`อ้างอิงค่าจองเฉลี่ยในตลาด ${benchmarkFee} บาท/ครั้ง (John Hub ฟรีค่าจอง 0.00 บาท)`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/90 text-[#059669] ring-1 ring-[#A7F3D0] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-[#059669]">
            ประหยัด {estimatedFeeSavedThb.toLocaleString("th-TH")}{" "}
            <span className="text-sm font-semibold text-[#047857]">บาท</span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#047857]">
            <PiggyBank className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>อ้างอิง {benchmarkFee} บาท/ครั้ง (ฟรีค่าจอง)</span>
          </p>
        </div>

        {/* KPI 3: Total Hours Parked */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B]">
              เวลาจอดสะสม
            </span>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#0F294A] ring-1 ring-[#E2E8F0]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums text-[#0F294A]">
            {totalHoursParked.toLocaleString("th-TH")}{" "}
            <span className="text-sm font-semibold text-[#475569]">ชม.</span>
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            รวมชั่วโมงเหมาจ่ายและต่อเวลา
          </p>
        </div>
      </div>

      {showBenchmarkInfo ? (
        <div
          role="note"
          className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs leading-relaxed text-[#1E3A8A]"
        >
          <span className="font-semibold">ความโปร่งใสในการคำนวณ:</span>{" "}
          คำนวณจากจำนวนการจองที่ชำระแล้วทั้งหมด ({totalBookings} ครั้ง) ×
          ค่าธรรมเนียมจองอ้างอิงในตลาด ({benchmarkFee} บาท/ครั้ง จากช่วง 20–50
          บาท) โดย John Hub ไม่เก็บค่าธรรมเนียมการจองเพิ่ม (0.00 บาท)
        </div>
      ) : null}
    </section>
  );
}
