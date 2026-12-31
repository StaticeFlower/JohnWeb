"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Printer,
  QrCode,
  ReceiptText,
  X,
} from "lucide-react";
import { ApiClientError, notificationsHistoryApi } from "@/lib/api-client";
import type { ReceiptDto } from "@/lib/types";
import { BrandLogo } from "@/components/BrandLogo";
import {
  formatBaht,
  formatThaiDateTime,
  formatThaiDateTimeRange,
} from "../formatters";

interface ReceiptModalProps {
  bookingId: string | null;
  onClose: () => void;
}

export function ReceiptModal({ bookingId, onClose }: ReceiptModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [receipt, setReceipt] = useState<ReceiptDto | null>(null);
  const [loadedBookingId, setLoadedBookingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    let active = true;

    notificationsHistoryApi
      .getReceipt(bookingId)
      .then((data) => {
        if (!active) return;
        setReceipt(data);
        setErrorMessage(null);
        setLoadedBookingId(bookingId);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setReceipt(null);
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "ไม่สามารถโหลดใบเสร็จอิเล็กทรอนิกส์ได้ในขณะนี้",
        );
        setLoadedBookingId(bookingId);
      });

    return () => {
      active = false;
    };
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [bookingId, onClose]);

  if (!bookingId) return null;

  const isLoading = loadedBookingId !== bookingId;
  const activeReceipt = loadedBookingId === bookingId ? receipt : null;
  const activeError = loadedBookingId === bookingId ? errorMessage : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ereceipt-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px] print:static print:block print:bg-white print:p-0"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <ReceiptText
              className="h-5 w-5 shrink-0 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <h2
              id="ereceipt-modal-title"
              className="truncate text-base font-bold text-[#0F294A]"
            >
              ใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt)
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างใบเสร็จ"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Receipt Body */}
        <div className="p-5 sm:p-6">
          {isLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="กำลังโหลดใบเสร็จ"
              className="space-y-4 py-4"
            >
              <div className="h-7 w-48 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : activeError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-medium text-[#B91C1C]"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <span>{activeError}</span>
            </div>
          ) : activeReceipt ? (
            <div className="space-y-5">
              {/* Printable Brand & Receipt Number */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-[#CBD5E1] pb-4">
                <div className="space-y-1">
                  <BrandLogo compact />
                  <p className="text-xs text-[#64748B]">
                    ใบเสร็จรับเงินอิเล็กทรอนิกส์ • John Hub Parking
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-mono text-sm font-bold text-[#0F294A]">
                    {activeReceipt.receiptNumber}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    ออกเมื่อ {formatThaiDateTime(activeReceipt.issuedAt)}
                  </p>
                </div>
              </div>

              {/* Booking & Vehicle Info */}
              <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#64748B]">ลานจอดรถ</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F294A]">
                    {activeReceipt.lotName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">รหัสการจอง</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#1D4ED8]">
                    #{activeReceipt.bookingCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">ป้ายทะเบียนรถ</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F294A]">
                    {activeReceipt.plateNumber}{" "}
                    <span className="font-normal text-[#475569]">
                      ({activeReceipt.province})
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">ช่วงเวลาที่จอด</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F294A]">
                    {formatThaiDateTimeRange(
                      activeReceipt.startTime,
                      activeReceipt.endTime,
                    )}
                  </dd>
                </div>
              </dl>

              {/* Itemized Charge Breakdown */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  รายละเอียดรายการชำระเงิน
                </p>

                <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-white">
                  {activeReceipt.lineItems.map((entry, index) => (
                    <div
                      key={`${entry.type}-${index}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <span className="text-[#334155]">{entry.label}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#0F294A]">
                        {formatBaht(entry.amount)} บาท
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between gap-3 bg-[#ECFDF5]/60 px-4 py-3 text-sm">
                    <span className="font-medium text-[#065F46]">
                      ค่าธรรมเนียมการจอง (Booking Fee)
                    </span>
                    <span className="shrink-0 font-bold tabular-nums text-[#059669]">
                      {activeReceipt.bookingFee === 0
                        ? "ฟรี 0.00 บาท"
                        : `${formatBaht(activeReceipt.bookingFee)} บาท`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 bg-[#F8FAFC] px-4 py-3.5">
                    <span className="text-sm font-bold text-[#0F294A]">
                      ยอดชำระสุทธิ
                    </span>
                    <span className="text-lg font-bold tabular-nums text-[#1D4ED8]">
                      {formatBaht(activeReceipt.totalAmount)} บาท
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Method Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F294A]">
                  <QrCode
                    className="h-4 w-4 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <span>
                    ชำระผ่าน {activeReceipt.paymentMethod || "Thai QR PromptPay"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>ชำระเงินครบถ้วนแล้ว</span>
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Modal Action Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            ปิดหน้าต่าง
          </button>
          {activeReceipt ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>พิมพ์ / บันทึก PDF</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
