"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
} from "lucide-react";
import { useSession } from "@/features/auth/hooks/useSession";
import { ThaiLicensePlateVisual } from "@/features/vehicles/components/ThaiLicensePlateVisual";
import { ApiClientError, bookingsApi } from "@/lib/api-client";
import type { BookingHistoryItem, BookingStatus } from "@/lib/types";
import {
  formatBahtDetailed,
  formatBookingTimeWindow,
  formatPackageLabel,
} from "../formatters";

function getBookingStatusBadge(status: BookingStatus) {
  switch (status) {
    case "PAID":
      return {
        label: "พร้อมเข้าจอด (LPR)",
        className: "border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]",
      };
    case "ACTIVE_IN_LOT":
      return {
        label: "กำลังจอดในลาน",
        className: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
      };
    case "OVERSTAY":
      return {
        label: "เกินเวลา (ต้องชำระ)",
        className: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
      };
    case "HOLD":
      return {
        label: "รอชำระ PromptPay",
        className: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
      };
    case "COMPLETED":
      return {
        label: "เสร็จสิ้น",
        className: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
      };
    default:
      return {
        label: status === "EXPIRED" ? "หมดอายุ" : "ยกเลิกแล้ว",
        className: "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]",
      };
  }
}

function BookingsIndexSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดรายการจองของฉัน"
      className="space-y-4"
    >
      <div className="h-8 w-52 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-44 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
      <div className="h-28 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
    </div>
  );
}

export function BookingsIndexView() {
  const { user, isLoading: isSessionLoading } = useSession();
  const [activeBookings, setActiveBookings] = useState<BookingHistoryItem[]>(
    [],
  );
  const [recentBookings, setRecentBookings] = useState<BookingHistoryItem[]>(
    [],
  );
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const userId = user?.id ?? null;

  const fetchBookings = useCallback(async () => {
    if (!userId) return;
    try {
      const [activeRes, completedRes] = await Promise.all([
        bookingsApi.list({ status: "ACTIVE", page: 1, pageSize: 20 }),
        bookingsApi.list({ status: "COMPLETED", page: 1, pageSize: 10 }),
      ]);
      setActiveBookings(activeRes.data);
      setRecentBookings(completedRes.data);
      setLoadedUserId(userId);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถโหลดรายการจองได้ กรุณาลองใหม่อีกครั้ง",
      );
      setLoadedUserId(userId);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    Promise.all([
      bookingsApi.list({ status: "ACTIVE", page: 1, pageSize: 20 }),
      bookingsApi.list({ status: "COMPLETED", page: 1, pageSize: 10 }),
    ])
      .then(([activeRes, completedRes]) => {
        if (!active) return;
        setActiveBookings(activeRes.data);
        setRecentBookings(completedRes.data);
        setLoadedUserId(userId);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดรายการจองได้ กรุณาลองใหม่อีกครั้ง",
        );
        setLoadedUserId(userId);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  if (isSessionLoading || (Boolean(userId) && loadedUserId !== userId)) {
    return <BookingsIndexSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-4 sm:py-8">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <Ticket className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#0F294A]">
            การจองและบัตรผ่าน LPR ของฉัน
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            เข้าสู่ระบบด้วยเบอร์มือถือไทย (SMS OTP) เพื่อดูบัตรผ่าน LPR
            ที่กำลังใช้งาน QR สำรอง ต่อเวลาจอด และใบเสร็จย้อนหลัง
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/login?next=/bookings"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF]"
            >
              <span>เข้าสู่ระบบเพื่อดูการจอง</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F294A] hover:bg-[#F8FAFC]"
            >
              ค้นหาที่จอดรถว่าง
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const hasAny = activeBookings.length > 0 || recentBookings.length > 0;

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F294A]">
              การจองของฉัน
            </h1>
            {activeBookings.length > 0 ? (
              <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-bold tabular-nums text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
                กำลังใช้งาน {activeBookings.length} รายการ
              </span>
            ) : null}
          </div>
          <p className="text-sm text-[#475569]">
            เปิดบัตรผ่าน LPR อัตโนมัติ ตรวจสอบสถานะซิงก์กล้อง หรือต่อเวลาจอดได้ทันที
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchBookings()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>รีเฟรช</span>
          </button>
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>จองที่จอดใหม่</span>
          </Link>
        </div>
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
            onClick={() => void fetchBookings()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[#FECACA] bg-white px-3.5 text-xs font-semibold text-[#B91C1C]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ลองโหลดใหม่</span>
          </button>
        </div>
      ) : null}

      {!hasAny && !error ? (
        <section
          role="status"
          className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <QrCode className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#0F294A]">
            ยังไม่มีรายการจองที่กำลังใช้งาน
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
            ค้นหาลานจอดที่เชื่อมกล้อง LPR ใกล้คุณ จองล่วงหน้าฟรีค่าจอง 0.00 บาท
            แล้วขับเข้า–ออกไม้กั้นไร้บัตรได้ทันที
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white shadow-xs hover:bg-[#1E40AF]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>ค้นหาที่จอดรถบนแผนที่</span>
          </Link>
        </section>
      ) : null}

      {/* Active LPR Pass Highlight Section */}
      {activeBookings.length > 0 ? (
        <section aria-label="บัตรผ่าน LPR ที่กำลังใช้งาน" className="space-y-4">
          <h2 className="text-sm font-bold text-[#0F294A]">
            บัตรผ่าน LPR ที่กำลังใช้งาน ({activeBookings.length})
          </h2>

          <div className="space-y-4">
            {activeBookings.map((item) => {
              const badge = getBookingStatusBadge(item.status);
              const plate = item.plateNumber || item.plateSnapshot || "—";
              const isOverstay = item.status === "OVERSTAY";

              return (
                <article
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border bg-white shadow-xs transition-all ${
                    isOverstay
                      ? "border-[#F59E0B] ring-2 ring-[#F59E0B]/20"
                      : "border-[#BFDBFE] hover:border-[#1D4ED8]"
                  }`}
                >
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                      <ThaiLicensePlateVisual
                        plateNumber={plate}
                        province={item.province ?? "กรุงเทพมหานคร"}
                        size="sm"
                      />

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                          >
                            {isOverstay ? (
                              <AlertTriangle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            ) : (
                              <Clock className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{badge.label}</span>
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-[#64748B]">
                            #{item.bookingCode}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-[#0F294A]">
                          {item.lotName}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock
                              className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              {formatBookingTimeWindow(
                                item.startTime,
                                item.endTime,
                              )}
                            </span>
                          </span>
                          {item.zoneLabel ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                                aria-hidden="true"
                              />
                              <span>{item.zoneLabel}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-[#64748B]">
                          {formatPackageLabel(item.packageType)}
                        </p>
                        <p className="text-base font-bold tabular-nums text-[#0F294A]">
                          {formatBahtDetailed(item.totalAmount)}
                        </p>
                      </div>

                      <Link
                        href={`/bookings/${item.id}`}
                        className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shadow-xs transition-colors ${
                          isOverstay
                            ? "bg-[#D97706] hover:bg-[#B45309]"
                            : "bg-[#1D4ED8] hover:bg-[#1E40AF]"
                        }`}
                      >
                        <span>
                          {isOverstay
                            ? "ชำระส่วนต่าง Overstay"
                            : "เปิดบัตรผ่าน LPR"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Recent Completed Bookings */}
      {recentBookings.length > 0 ? (
        <section aria-label="ประวัติการจอดล่าสุด" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F294A]">
              การจอดที่เสร็จสิ้นล่าสุด
            </h2>
            <Link
              href="/account"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              ดูประวัติทั้งหมด &amp; ใบเสร็จ →
            </Link>
          </div>

          <div className="divide-y divide-[#F1F5F9] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            {recentBookings.map((item) => {
              const plate = item.plateNumber || item.plateSnapshot || "—";
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>เสร็จสิ้น</span>
                      </span>
                      <span className="text-xs font-bold text-[#0F294A]">
                        {item.lotName}
                      </span>
                      <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold text-[#334155]">
                        {plate}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      #{item.bookingCode} •{" "}
                      {formatBookingTimeWindow(item.startTime, item.endTime)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <span className="text-sm font-bold tabular-nums text-[#0F294A]">
                      {formatBahtDetailed(item.totalAmount)}
                    </span>
                    <Link
                      href={`/bookings/${item.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      <span>ดูรายละเอียด</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
