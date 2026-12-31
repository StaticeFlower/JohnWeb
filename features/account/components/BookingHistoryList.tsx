"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CarFront,
  ChevronLeft,
  ChevronRight,
  History,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import { ApiClientError, notificationsHistoryApi } from "@/lib/api-client";
import type {
  BookingHistoryFilterStatus,
  BookingHistoryItem,
  PaginationMeta,
} from "@/lib/types";
import {
  formatBaht,
  formatThaiDateTimeRange,
  getBookingStatusBadge,
  getPackageLabel,
} from "../formatters";
import { ReceiptModal } from "./ReceiptModal";

const FILTER_TABS: ReadonlyArray<{
  value: BookingHistoryFilterStatus;
  label: string;
}> = [
  { value: "ALL", label: "ทั้งหมด" },
  { value: "ACTIVE", label: "กำลังใช้งาน" },
  { value: "COMPLETED", label: "เสร็จสิ้น" },
];

const PAGE_SIZE = 10;

interface FetchResultState {
  requestKey: string;
  items: BookingHistoryItem[];
  pagination: PaginationMeta;
  error: string | null;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  pageSize: PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
};

export function BookingHistoryList() {
  const [filterStatus, setFilterStatus] =
    useState<BookingHistoryFilterStatus>("ALL");
  const [page, setPage] = useState(1);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [selectedReceiptBookingId, setSelectedReceiptBookingId] = useState<
    string | null
  >(null);

  const requestKey = `${filterStatus}:${page}:${reloadNonce}`;
  const [result, setResult] = useState<FetchResultState>({
    requestKey: "",
    items: [],
    pagination: EMPTY_PAGINATION,
    error: null,
  });

  useEffect(() => {
    let active = true;
    notificationsHistoryApi
      .listBookings({
        status: filterStatus,
        page,
        pageSize: PAGE_SIZE,
      })
      .then((res) => {
        if (!active) return;
        setResult({
          requestKey,
          items: res.data,
          pagination: res.pagination,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setResult({
          requestKey,
          items: [],
          pagination: EMPTY_PAGINATION,
          error:
            error instanceof ApiClientError
              ? error.message
              : "ไม่สามารถโหลดประวัติการจอดรถได้ กรุณาลองใหม่",
        });
      });

    return () => {
      active = false;
    };
  }, [filterStatus, page, requestKey]);

  const handleFilterChange = useCallback(
    (nextStatus: BookingHistoryFilterStatus) => {
      setFilterStatus(nextStatus);
      setPage(1);
    },
    [],
  );

  const isLoading = result.requestKey !== requestKey;
  const items = result.items;
  const pagination = result.pagination;
  const errorMessage = isLoading ? null : result.error;

  return (
    <>
      <section
        aria-labelledby="booking-history-heading"
        className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F294A] text-white">
              <History className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="booking-history-heading"
                className="text-base font-bold text-[#0F294A]"
              >
                ประวัติการจอดรถ &amp; ใบเสร็จ
              </h2>
              <p className="text-xs text-[#64748B]">
                ตรวจสอบรายการจอง เปิดบัตรผ่าน LPR และดาวน์โหลด e-Receipt
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="กรองสถานะประวัติการจอง"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FILTER_TABS.map((tab) => {
              const active = filterStatus === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterChange(tab.value)}
                  className={`inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    active
                      ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1] hover:bg-white hover:text-[#0F294A]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          {isLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="กำลังโหลดประวัติการจอง"
              className="space-y-3"
            >
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : errorMessage ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2 text-xs font-medium text-[#B91C1C]">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ลองใหม่</span>
              </button>
            </div>
          ) : items.length === 0 ? (
            <div
              role="status"
              className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center"
            >
              <CalendarClock
                className="mx-auto h-9 w-9 text-[#94A3B8]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-bold text-[#0F294A]">
                {filterStatus === "ACTIVE"
                  ? "ยังไม่มีการจองที่กำลังใช้งาน"
                  : filterStatus === "COMPLETED"
                    ? "ยังไม่มีประวัติการจอดที่เสร็จสิ้น"
                    : "ยังไม่มีประวัติการจองที่จอดรถ"}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                เริ่มค้นหาลานจอดว่างสดจากกล้อง LPR และจองล่วงหน้าได้ฟรีค่าจอง
              </p>
              <Link
                href="/"
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF]"
              >
                <span>ค้นหาที่จอดรถว่าง</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const badge = getBookingStatusBadge(item.status);
                const canViewReceipt =
                  item.status === "PAID" ||
                  item.status === "ACTIVE_IN_LOT" ||
                  item.status === "OVERSTAY" ||
                  item.status === "COMPLETED";

                return (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 transition-colors hover:border-[#CBD5E1] hover:bg-white"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#64748B]">
                            #{item.bookingCode}
                          </span>
                        </div>

                        <p className="truncate text-sm font-bold text-[#0F294A]">
                          {item.lotName}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                          <span>
                            {formatThaiDateTimeRange(
                              item.startTime,
                              item.endTime,
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 font-semibold text-[#0F294A]">
                            <CarFront
                              className="h-3 w-3 text-[#1D4ED8]"
                              aria-hidden="true"
                            />
                            <span>
                              {item.plateNumber || item.plateSnapshot || "—"}
                            </span>
                          </span>
                          <span className="text-[#64748B]">
                            {getPackageLabel(item.packageType)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p className="text-base font-bold tabular-nums text-[#0F294A]">
                            {formatBaht(item.totalAmount)} บาท
                          </p>
                          <p className="text-[11px] font-medium text-[#059669]">
                            ฟรีค่าจอง 0.00 บาท
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {badge.isActive ? (
                            <Link
                              href={`/bookings/${encodeURIComponent(item.id)}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                            >
                              <span>เปิดบัตรผ่าน →</span>
                            </Link>
                          ) : null}

                          {canViewReceipt ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedReceiptBookingId(item.id)
                              }
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F294A] transition-colors hover:border-[#94A3B8] hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                            >
                              <ReceiptText
                                className="h-3.5 w-3.5 text-[#1D4ED8]"
                                aria-hidden="true"
                              />
                              <span>ดูใบเสร็จ</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {!isLoading && pagination.totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs">
              <span className="text-[#64748B] tabular-nums">
                หน้า {pagination.page} จาก {pagination.totalPages} (
                {pagination.totalItems} รายการ)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 font-semibold text-[#0F294A] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ก่อนหน้า</span>
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 font-semibold text-[#0F294A] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>ถัดไป</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <ReceiptModal
        bookingId={selectedReceiptBookingId}
        onClose={() => setSelectedReceiptBookingId(null)}
      />
    </>
  );
}
