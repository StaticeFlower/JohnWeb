"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CarFront,
  Check,
  Clock,
  Loader2,
  Printer,
  ReceiptText,
  Sparkles,
  X,
} from "lucide-react";
import { ThaiLicensePlateVisual } from "@/features/vehicles/components/ThaiLicensePlateVisual";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import {
  ApiClientError,
  bookingsApi,
  createIdempotencyKey,
} from "@/lib/api-client";
import type {
  BookingPassDto,
  ExtendBookingResponse,
  OverstayPaymentResponse,
  ReceiptDto,
} from "@/lib/types";
import {
  formatBahtDetailed,
  formatBookingTimeWindow,
  formatThaiDateShort,
  formatThaiTime,
} from "../formatters";
import { PromptPayQrCard } from "./PromptPayQrCard";

/* -------------------------------------------------------------------------- */
/* Extend Parking Modal (+1h / +2h PromptPay)                                 */
/* -------------------------------------------------------------------------- */

interface ExtendBookingModalProps {
  booking: BookingPassDto;
  onClose: () => void;
  onExtended: () => Promise<void>;
}

export function ExtendBookingModal({
  booking,
  onClose,
  onExtended,
}: ExtendBookingModalProps) {
  const [hours, setHours] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extensionResult, setExtensionResult] =
    useState<ExtendBookingResponse | null>(null);
  const idempotencyRef = useRef<{ hours: number; key: string } | null>(null);

  const handleStartExtend = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);

    let key: string;
    if (idempotencyRef.current?.hours === hours) {
      key = idempotencyRef.current.key;
    } else {
      key = createIdempotencyKey("ext");
      idempotencyRef.current = { hours, key };
    }

    try {
      const res = await bookingsApi.extend(
        booking.id,
        { additionalHours: hours },
        key,
      );
      setExtensionResult(res);
    } catch (err) {
      idempotencyRef.current = null;
      setError(
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถสร้างรายการต่อเวลาจอดได้ กรุณาลองใหม่",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaid = () => {
    void onExtended().then(() => {
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="extend-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2
              id="extend-modal-title"
              className="text-base font-bold text-[#0F294A]"
            >
              ต่อเวลาจอดรถล่วงหน้า
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างต่อเวลาจอด"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F294A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {extensionResult ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]">
                เวลาสิ้นสุดใหม่หลังชำระ:{" "}
                <strong className="tabular-nums">
                  {formatThaiTime(extensionResult.proposedEndTime)} น.
                </strong>{" "}
                (ขยาย Whitelist กล้อง LPR อัตโนมัติ)
              </div>
              <PromptPayQrCard
                payment={extensionResult.payment}
                bookingCode={booking.bookingCode}
                title={`ชำระค่าต่อเวลาจอด (+${hours} ชม.)`}
                compact
                onPaid={handlePaid}
                onCancel={() => {
                  setExtensionResult(null);
                  idempotencyRef.current = null;
                }}
                cancelLabel="เปลี่ยนจำนวนชั่วโมง"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#475569]">
                เวลาสิ้นสุดเดิม:{" "}
                <strong className="text-[#0F294A] tabular-nums">
                  {formatThaiTime(booking.endTime)} น.
                </strong>{" "}
                • เมื่อชำระ PromptPay สำเร็จ ระบบจะขยายสิทธิ์ออกไม้กั้น LPR
                และเลื่อนแจ้งเตือนก่อนหมดเวลา 15 นาทีให้อัตโนมัติ
              </p>

              <div
                role="radiogroup"
                aria-label="เลือกจำนวนชั่วโมงที่ต้องการต่อเพิ่ม"
                className="grid grid-cols-2 gap-3"
              >
                {([1, 2] as const).map((optionHours) => {
                  const active = hours === optionHours;
                  return (
                    <button
                      key={optionHours}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setHours(optionHours)}
                      className={`rounded-xl border p-3.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                        active
                          ? "border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/15"
                          : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                      }`}
                    >
                      <span className="block text-base font-bold text-[#0F294A]">
                        +{optionHours} ชั่วโมง
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#64748B]">
                        ขยายสิทธิ์ LPR ทันที
                      </span>
                    </button>
                  );
                })}
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 flex-1 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleStartExtend()}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-65"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>กำลังสร้าง QR...</span>
                    </>
                  ) : (
                    <span>สร้าง QR ต่อเวลา (+{hours} ชม.)</span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Overstay PromptPay Settlement Modal                                        */
/* -------------------------------------------------------------------------- */

interface OverstayPaymentModalProps {
  booking: BookingPassDto;
  onClose: () => void;
  onSettled: () => Promise<void>;
}

export function OverstayPaymentModal({
  booking,
  onClose,
  onSettled,
}: OverstayPaymentModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overstayRes, setOverstayRes] =
    useState<OverstayPaymentResponse | null>(null);
  const initiatedRef = useRef(false);

  useEffect(() => {
    if (initiatedRef.current) return;
    initiatedRef.current = true;
    const key = createIdempotencyKey("overstay");

    bookingsApi
      .createOverstayPayment(booking.id, key)
      .then((res) => {
        setOverstayRes(res);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถสร้างรายการชำระค่าจอดเกินเวลาได้",
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [booking.id]);

  const handlePaid = () => {
    void onSettled().then(() => {
      onClose();
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="overstay-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <h2
            id="overstay-modal-title"
            className="text-base font-bold text-[#0F294A]"
          >
            ชำระค่าจอดเกินเวลา (Overstay)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างชำระค่าจอดเกินเวลา"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F294A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Loader2
                className="h-7 w-7 animate-spin text-[#1D4ED8]"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-[#0F294A]">
                กำลังคำนวณยอดส่วนต่างและสร้าง Thai QR PromptPay...
              </p>
            </div>
          ) : error || !overstayRes ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error ?? "ไม่พบยอดค้างชำระ Overstay"}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-full rounded-xl bg-[#0F294A] text-sm font-semibold text-white hover:bg-[#163760]"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                เกินเวลา{" "}
                <strong className="tabular-nums">
                  {overstayRes.overstayHours} ชั่วโมง
                </strong>{" "}
                • ยอดส่วนต่าง{" "}
                <strong className="tabular-nums">
                  {formatBahtDetailed(overstayRes.amount)}
                </strong>{" "}
                (เมื่อชำระแล้วไม้กั้นขาออกจะเปิดให้อัตโนมัติ)
              </div>
              <PromptPayQrCard
                payment={overstayRes.payment}
                bookingCode={booking.bookingCode}
                title="สแกนจ่ายส่วนต่าง Overstay เพื่อเปิดไม้กั้นขาออก"
                compact
                onPaid={handlePaid}
                onCancel={onClose}
                cancelLabel="ปิดไว้ก่อน"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Switch Vehicle Modal                                                       */
/* -------------------------------------------------------------------------- */

interface SwitchVehicleModalProps {
  booking: BookingPassDto;
  onClose: () => void;
  onSwitched: () => Promise<void>;
}

export function SwitchVehicleModal({
  booking,
  onClose,
  onSwitched,
}: SwitchVehicleModalProps) {
  const { vehicles, isLoading } = useVehicles();
  const [selectedId, setSelectedId] = useState<string>(booking.vehicleId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otherVehicles = vehicles.filter((v) => v.id !== booking.vehicleId);

  const handleConfirm = async () => {
    if (!selectedId || selectedId === booking.vehicleId || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await bookingsApi.switchVehicle(booking.id, { vehicleId: selectedId });
      await onSwitched();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถสลับป้ายทะเบียนได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-vehicle-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <CarFront className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2
              id="switch-vehicle-title"
              className="text-base font-bold text-[#0F294A]"
            >
              สลับป้ายทะเบียนรถที่จะเข้าจอด
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสลับรถ"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-[#475569]">
            สลับรถได้ฟรีโดยไม่เสียค่าใช้จ่าย ระบบจะยกเลิก Whitelist ของ{" "}
            <strong className="text-[#0F294A]">{booking.plateSnapshot}</strong>{" "}
            และซิงก์ป้ายทะเบียนใหม่เข้ากล้อง LPR ให้อัตโนมัติ
          </p>

          {isLoading ? (
            <div className="h-24 animate-pulse rounded-xl bg-[#F1F5F9]" />
          ) : otherVehicles.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center">
              <p className="text-sm font-bold text-[#0F294A]">
                ยังไม่มีรถคันอื่นที่บันทึกไว้
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                เพิ่มป้ายทะเบียนรถคันที่ 2 ที่หน้า รถของฉัน ก่อนกลับมาสลับรถ
              </p>
              <Link
                href="/vehicles"
                className="mt-3 inline-flex h-9 items-center justify-center rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                ไปที่หน้า รถของฉัน
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {vehicles.map((vehicle) => {
                const isCurrent = vehicle.id === booking.vehicleId;
                const isSelected = vehicle.id === selectedId;
                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    disabled={isCurrent}
                    onClick={() => setSelectedId(vehicle.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                      isCurrent
                        ? "cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] opacity-70"
                        : isSelected
                          ? "border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/15"
                          : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                    }`}
                  >
                    <ThaiLicensePlateVisual
                      plateNumber={vehicle.plateNumber}
                      province={vehicle.province}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#0F294A]">
                        {vehicle.modelColor || vehicle.vehicleType}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {isCurrent
                          ? "ป้ายทะเบียนปัจจุบันของการจองนี้"
                          : "เลือกเพื่อซิงก์เข้ากล้อง LPR"}
                      </p>
                    </div>
                    {isSelected && !isCurrent ? (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 flex-1 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              ยกเลิก
            </button>
            {otherVehicles.length > 0 ? (
              <button
                type="button"
                disabled={
                  isSubmitting || !selectedId || selectedId === booking.vehicleId
                }
                onClick={() => void handleConfirm()}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>กำลังสลับรถ...</span>
                  </>
                ) : (
                  <span>ยืนยันสลับป้ายทะเบียน</span>
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Printable e-Receipt Modal (GET /api/v1/bookings/:id/receipt)               */
/* -------------------------------------------------------------------------- */

interface BookingReceiptModalProps {
  bookingId: string;
  onClose: () => void;
}

export function BookingReceiptModal({
  bookingId,
  onClose,
}: BookingReceiptModalProps) {
  const [receipt, setReceipt] = useState<ReceiptDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    bookingsApi
      .getReceipt(bookingId)
      .then((data) => {
        if (!active) return;
        setReceipt(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดข้อมูลใบเสร็จรับเงินอิเล็กทรอนิกส์ได้",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-receipt-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[2px]"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <ReceiptText
              className="h-5 w-5 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <h2
              id="booking-receipt-title"
              className="text-base font-bold text-[#0F294A]"
            >
              ใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างใบเสร็จ"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2
                className="h-7 w-7 animate-spin text-[#1D4ED8]"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-sm font-medium text-[#475569]">
                กำลังดึงข้อมูลใบเสร็จรับเงิน...
              </p>
            </div>
          ) : error || !receipt ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error ?? "ยังไม่มีใบเสร็จสำหรับรายการนี้"}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-10 w-full rounded-xl bg-[#0F294A] text-sm font-semibold text-white"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Receipt Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-[#0F294A] p-4 text-white">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[#93C5FD] uppercase">
                    JOHN HUB • E-RECEIPT
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {receipt.receiptNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1]">
                    ออกใบเสร็จเมื่อ {formatThaiDateShort(receipt.issuedAt)} เวลา{" "}
                    {formatThaiTime(receipt.issuedAt)} น.
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#059669] px-3 py-1 text-xs font-bold text-white">
                  ชำระเงินแล้ว
                </span>
              </div>

              {/* Metadata Grid */}
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs">
                <div>
                  <dt className="text-[#64748B]">รหัสการจอง</dt>
                  <dd className="mt-0.5 font-bold tabular-nums text-[#0F294A]">
                    #{receipt.bookingCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">ช่องทางชำระเงิน</dt>
                  <dd className="mt-0.5 font-bold text-[#0F294A]">
                    {receipt.paymentMethod}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#64748B]">ลานจอดรถ</dt>
                  <dd className="mt-0.5 font-bold text-[#0F294A]">
                    {receipt.lotName}
                    {receipt.zoneLabel ? ` • ${receipt.zoneLabel}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">ป้ายทะเบียน</dt>
                  <dd className="mt-0.5 font-bold text-[#0F294A]">
                    {receipt.plateNumber} ({receipt.province})
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">ช่วงเวลาจอด</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F294A]">
                    {formatBookingTimeWindow(receipt.startTime, receipt.endTime)}
                  </dd>
                </div>
              </dl>

              {/* Line Items */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-[#0F294A]">
                  รายการค่าบริการ
                </h3>
                <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0]">
                  {receipt.lineItems.map((item, idx) => (
                    <div
                      key={`${item.type}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-[#334155]">
                        {item.label}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-[#0F294A]">
                        {formatBahtDetailed(item.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-[#475569]">
                      <Sparkles
                        className="h-3.5 w-3.5 text-[#059669]"
                        aria-hidden="true"
                      />
                      <span>ค่าธรรมเนียมการจอง</span>
                    </span>
                    <span className="font-bold tabular-nums text-[#059669]">
                      {receipt.bookingFee === 0
                        ? "ฟรี (0.00 บาท)"
                        : formatBahtDetailed(receipt.bookingFee)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 bg-[#F8FAFC] px-3.5 py-3">
                    <span className="text-sm font-bold text-[#0F294A]">
                      ยอดรวมสุทธิ
                    </span>
                    <span className="text-lg font-bold tabular-nums text-[#1D4ED8]">
                      {formatBahtDetailed(receipt.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white hover:bg-[#1E40AF]"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>พิมพ์ / บันทึก PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  ปิด
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
