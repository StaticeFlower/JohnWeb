"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CarFront,
  Check,
  Clock,
  ExternalLink,
  Loader2,
  LogIn,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useSession } from "@/features/auth/hooks/useSession";
import {
  formatBaht,
  formatDistance,
  getStatusPresentation,
  normalizeLotPackages,
  TIME_SLOT_PRESETS,
} from "@/features/discovery/formatters";
import type {
  ParkingLotDetail,
  ParkingLotSummary,
} from "@/features/discovery/types";
import { ThaiLicensePlateVisual } from "@/features/vehicles/components/ThaiLicensePlateVisual";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import {
  ApiClientError,
  bookingsApi,
  createIdempotencyKey,
} from "@/lib/api-client";
import type {
  BookingPackageType,
  CreateBookingResponse,
} from "@/lib/types";
import {
  ARRIVAL_OPTIONS,
  formatBahtDetailed,
  resolveArrivalIso,
  type ArrivalOption,
} from "../formatters";
import { notifyBookingsChanged } from "../hooks/useBookingPolling";
import { PromptPayQrCard } from "./PromptPayQrCard";

interface BookingCheckoutFlowProps {
  lot: ParkingLotSummary | null;
  detail: ParkingLotDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  activeTimeSlotId?: string;
  mode: "panel" | "page";
  onBackToList?: () => void;
}

function toBookingPackageType(raw: string): BookingPackageType {
  if (raw === "HOURS_3") return "HOURS_3";
  if (raw === "DAY_PASS") return "DAY_PASS";
  return "HOURS_2";
}

export function BookingCheckoutFlow({
  lot,
  detail,
  isLoadingDetail,
  detailError,
  activeTimeSlotId = "today-13-15",
  mode,
  onBackToList,
}: BookingCheckoutFlowProps) {
  const router = useRouter();
  const { user, isLoading: isLoadingAuth } = useSession();
  const {
    vehicles,
    defaultVehicle,
    isLoading: isLoadingVehicles,
  } = useVehicles();

  const [selectedPackageKeyByLot, setSelectedPackageKeyByLot] = useState<
    Record<string, string>
  >({});
  const [manualVehicleId, setManualVehicleId] = useState<string | null>(null);
  const [arrivalOptionId, setArrivalOptionId] =
    useState<ArrivalOption["id"]>("now");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeCheckout, setActiveCheckout] =
    useState<CreateBookingResponse | null>(null);
  const [intentEpoch, setIntentEpoch] = useState(0);

  const idempotencyRef = useRef<{ signature: string; key: string } | null>(
    null,
  );

  const activeLot = detail ?? lot;

  const packages = useMemo(
    () => (activeLot ? normalizeLotPackages(activeLot) : []),
    [activeLot],
  );

  const activeTimePreset = useMemo(
    () =>
      TIME_SLOT_PRESETS.find((preset) => preset.id === activeTimeSlotId) ??
      TIME_SLOT_PRESETS[0],
    [activeTimeSlotId],
  );

  const selectedVehicle = useMemo(() => {
    if (manualVehicleId) {
      const found = vehicles.find((v) => v.id === manualVehicleId);
      if (found) return found;
    }
    return defaultVehicle ?? vehicles[0] ?? null;
  }, [manualVehicleId, vehicles, defaultVehicle]);

  const checkoutForCurrentLot =
    activeLot && activeCheckout?.booking.lotId === activeLot.id
      ? activeCheckout
      : null;

  const handleCheckoutPaid = useCallback(() => {
    if (!checkoutForCurrentLot) return;
    notifyBookingsChanged();
    router.push(`/bookings/${checkoutForCurrentLot.booking.id}`);
  }, [checkoutForCurrentLot, router]);

  if (!activeLot) {
    return (
      <aside
        aria-label="รายละเอียดลานจอดที่เลือก"
        className="flex h-full flex-col items-center justify-center bg-white p-6 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#64748B]">
          <MapPin className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-3 text-base font-bold text-[#0F294A]">
          เลือกลานจอดเพื่อดูรายละเอียดและจองล่วงหน้า
        </h2>
        <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[#64748B]">
          คลิกที่การ์ดลานจอดด้านซ้ายหรือหมุดราคาบนแผนที่เพื่อเลือกแพ็กเกจและชำระด้วย
          PromptPay
        </p>
      </aside>
    );
  }

  const preferredPackageId = selectedPackageKeyByLot[activeLot.id];
  const matchedByTimeSlot =
    packages.find((pkg) =>
      activeTimePreset.hours >= 8
        ? pkg.packageType === "DAY_PASS"
        : pkg.durationHours === activeTimePreset.hours,
    ) ?? packages[0];

  const selectedPackage =
    packages.find((pkg) => pkg.id === preferredPackageId) ?? matchedByTimeSlot;

  const statusUI = getStatusPresentation(
    activeLot.availabilityStatus,
    activeLot.availableSlots,
    activeLot.totalSlots,
  );
  const isFull =
    activeLot.availabilityStatus === "FULL" ||
    !activeLot.bookingOpen ||
    activeLot.availableSlots <= 0;
  const distanceLabel = formatDistance(
    activeLot.distanceMeters,
    activeLot.distanceKm,
  );
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${activeLot.lat},${activeLot.lng}`;
  const loginRedirectHref = `/login?next=${encodeURIComponent(`/book/${activeLot.id}`)}`;

  const handleCreateBooking = async () => {
    if (!selectedPackage || !selectedVehicle || isFull || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const packageType = toBookingPackageType(selectedPackage.packageType);
    const signature = `${activeLot.id}:${selectedVehicle.id}:${packageType}:${arrivalOptionId}:${intentEpoch}`;

    let idempotencyKey: string;
    if (idempotencyRef.current?.signature === signature) {
      idempotencyKey = idempotencyRef.current.key;
    } else {
      idempotencyKey = createIdempotencyKey("book");
      idempotencyRef.current = { signature, key: idempotencyKey };
    }

    try {
      const response = await bookingsApi.create(
        {
          lotId: activeLot.id,
          vehicleId: selectedVehicle.id,
          startTime: resolveArrivalIso(arrivalOptionId),
          packageType,
        },
        idempotencyKey,
      );
      setActiveCheckout(response);
      notifyBookingsChanged();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          router.push(loginRedirectHref);
          return;
        }
        // Reset idempotency key if rejected with a non-retryable error
        if (err.status >= 400 && err.status < 500 && err.code !== "IDEMPOTENCY_IN_FLIGHT") {
          idempotencyRef.current = null;
        }
        setSubmitError(err.message);
      } else {
        setSubmitError("ไม่สามารถสร้างรายการจองได้ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetCheckout = () => {
    setActiveCheckout(null);
    setSubmitError(null);
    setIntentEpoch((prev) => prev + 1);
    idempotencyRef.current = null;
  };

  const isPanel = mode === "panel";

  const bodyContent = (
    <div
      className={
        isPanel
          ? "min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5"
          : "space-y-5"
      }
    >
      {/* If PromptPay QR has been generated, show live PromptPay Checkout */}
      {checkoutForCurrentLot ? (
        <div className="space-y-3">
          {/* Selected plate + lot summary strip */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2.5 text-xs">
            <div className="min-w-0">
              <p className="font-bold text-[#0F294A]">
                ป้ายทะเบียน {checkoutForCurrentLot.booking.plateSnapshot}
              </p>
              <p className="truncate text-[11px] text-[#334155]">
                {checkoutForCurrentLot.booking.province} •{" "}
                {checkoutForCurrentLot.booking.zoneLabel}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
              ล็อกช่องแล้ว
            </span>
          </div>

          <PromptPayQrCard
            payment={checkoutForCurrentLot.payment}
            bookingCode={checkoutForCurrentLot.booking.bookingCode}
            freeBookingFee={checkoutForCurrentLot.booking.bookingFee === 0}
            compact={isPanel}
            onPaid={handleCheckoutPaid}
            onCancel={handleResetCheckout}
            cancelLabel="เปลี่ยนแพ็กเกจ / ป้ายทะเบียน"
          />
        </div>
      ) : (
        <>
          {/* LPR + Grace Period Capabilities */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F294A]">
                <Camera
                  className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]"
                  aria-hidden="true"
                />
                <span>ระบบเข้าออกลาน</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#334155]">
                {activeLot.lprTagLabel}
              </p>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F294A]">
                <Clock
                  className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                  aria-hidden="true"
                />
                <span>สิทธิ์เข้าช้า (Grace)</span>
              </div>
              <p className="mt-1 text-xs font-medium text-[#334155]">
                เข้าช้าได้ {activeLot.gracePeriodMins} นาที
              </p>
            </div>
          </div>

          {/* Duration Package Selector */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#0F294A]">
                1. เลือกแพ็กเกจระยะเวลาจอด
              </h3>
              <span className="text-[11px] text-[#64748B]">
                {isPanel ? activeTimePreset.shortLabel : `ขั้นต่ำ ${activeLot.minBookHours} ชม.`}
              </span>
            </div>

            {detailError ? (
              <p className="mt-1 text-[11px] text-[#B45309]">
                ใช้ราคาคำนวณมาตรฐานชั่วคราว ({detailError})
              </p>
            ) : null}

            <div
              role="radiogroup"
              aria-label="เลือกแพ็กเกจระยะเวลาจอด"
              className="mt-2 grid grid-cols-3 gap-2"
            >
              {packages.map((pkg) => {
                const checked = selectedPackage?.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    disabled={isFull}
                    onClick={() => {
                      setSelectedPackageKeyByLot((prev) => ({
                        ...prev,
                        [activeLot.id]: pkg.id,
                      }));
                      setSubmitError(null);
                    }}
                    className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-55 ${
                      checked && !isFull
                        ? "border-[#1D4ED8] bg-[#EFF6FF] ring-2 ring-[#1D4ED8]/15"
                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        checked && !isFull ? "text-[#1D4ED8]" : "text-[#475569]"
                      }`}
                    >
                      {pkg.label}
                    </span>
                    <span className="mt-0.5 text-base font-bold tabular-nums text-[#0F294A]">
                      {formatBaht(pkg.totalAmount)}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-[#059669]">
                      {pkg.freeBookingFee
                        ? "ฟรีค่าจอง"
                        : `+ค่าจอง ฿${pkg.bookingFee}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {isLoadingDetail ? (
              <p className="mt-1 text-[11px] text-[#64748B]">
                กำลังอัปเดตแพ็กเกจล่าสุดจากเซิร์ฟเวอร์...
              </p>
            ) : null}
          </div>

          {/* Arrival Time Selector */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#0F294A]">
                2. เวลาเริ่มเข้าจอด
              </h3>
              <span className="text-[11px] text-[#64748B]">
                เข้าช้าได้ +{activeLot.gracePeriodMins} นาที
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="เลือกเวลาเริ่มเข้าจอด"
              className="mt-2 grid grid-cols-3 gap-2"
            >
              {ARRIVAL_OPTIONS.map((option) => {
                const active = arrivalOptionId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isFull}
                    onClick={() => setArrivalOptionId(option.id)}
                    className={`rounded-xl border px-2 py-2 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-55 ${
                      active && !isFull
                        ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1]"
                    }`}
                  >
                    <span className="block text-xs font-semibold">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Thai License Plate Picker */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#0F294A]">
                3. ป้ายทะเบียนรถสำหรับกล้อง LPR
              </h3>
              {user ? (
                <Link
                  href="/vehicles"
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>จัดการรถ</span>
                </Link>
              ) : null}
            </div>

            {isLoadingAuth ? (
              <div
                className="mt-2 h-20 animate-pulse rounded-xl bg-[#F1F5F9]"
                aria-hidden="true"
              />
            ) : !user ? (
              <div className="mt-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
                <div className="flex items-start gap-2.5">
                  <CarFront
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-xs">
                    <p className="font-bold text-[#0F294A]">
                      เข้าสู่ระบบเพื่อเลือกป้ายทะเบียนรถของคุณ
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                      ใช้เบอร์มือถือรับ SMS OTP เพื่อซิงก์ป้ายทะเบียนเข้ากล้อง
                      LPR และรับบัตรผ่านอัตโนมัติ
                    </p>
                  </div>
                </div>
              </div>
            ) : isLoadingVehicles ? (
              <div
                className="mt-2 h-20 animate-pulse rounded-xl bg-[#F1F5F9]"
                aria-hidden="true"
              />
            ) : vehicles.length === 0 ? (
              <div className="mt-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
                <div className="flex items-start gap-2.5">
                  <CarFront
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-xs">
                    <p className="font-bold text-[#92400E]">
                      ยังไม่มีป้ายทะเบียนรถที่บันทึกไว้
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#B45309]">
                      เพิ่มป้ายทะเบียนรถก่อนจองเพื่อให้กล้อง LPR
                      เปิดไม้กั้นอัตโนมัติได้ทันที
                    </p>
                    <Link
                      href="/vehicles"
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#0F294A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#163760]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>เพิ่มป้ายทะเบียนที่หน้า รถของฉัน</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : selectedVehicle ? (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-2.5">
                  <ThaiLicensePlateVisual
                    plateNumber={selectedVehicle.plateNumber}
                    province={selectedVehicle.province}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedVehicle.isDefault ? (
                        <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                          รถคันหลัก
                        </span>
                      ) : null}
                      {selectedVehicle.lprVerified ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>LPR พร้อมใช้</span>
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[#0F294A]">
                      {selectedVehicle.modelColor || selectedVehicle.vehicleType}
                    </p>
                    <p className="truncate text-[11px] text-[#64748B]">
                      ซิงก์เข้ากล้อง LPR ทันทีหลังจ่าย
                    </p>
                  </div>
                </div>

                {vehicles.length > 1 ? (
                  <div
                    role="radiogroup"
                    aria-label="สลับป้ายทะเบียนรถที่จะใช้จอง"
                    className="flex flex-wrap gap-1.5"
                  >
                    {vehicles.map((v) => {
                      const isPicked = v.id === selectedVehicle.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          role="radio"
                          aria-checked={isPicked}
                          onClick={() => {
                            setManualVehicleId(v.id);
                            setSubmitError(null);
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            isPicked
                              ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                              : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                          }`}
                        >
                          <span>{v.plateNumber}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Transparent Pricing Summary */}
          {selectedPackage ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>ค่าจอดเหมาขั้นต่ำ ({selectedPackage.label})</span>
                <span className="font-semibold tabular-nums text-[#0F294A]">
                  {formatBahtDetailed(selectedPackage.baseAmount)}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#059669]"
                    aria-hidden="true"
                  />
                  <span>ค่าธรรมเนียมการจอง</span>
                </span>
                {selectedPackage.freeBookingFee ? (
                  <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-bold tabular-nums text-[#059669]">
                    ฟรี (0.00 บาท)
                  </span>
                ) : (
                  <span className="font-semibold tabular-nums text-[#0F294A]">
                    {formatBahtDetailed(selectedPackage.bookingFee)}
                  </span>
                )}
              </div>

              <div className="my-2.5 h-px bg-[#E2E8F0]" />

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#0F294A]">
                  ยอดชำระสุทธิ
                </span>
                <span className="text-xl font-bold tabular-nums text-[#1D4ED8]">
                  {formatBahtDetailed(selectedPackage.totalAmount)}
                </span>
              </div>
            </div>
          ) : null}

          {isFull ? (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">ลานจอดนี้เต็มแล้วหรือปิดรับจองชั่วคราว</p>
                <p className="mt-0.5 text-[#B91C1C]">
                  ระบบปิดปุ่มจองอัตโนมัติเพื่อป้องกันการจองซ้อน กรุณาเลือกลานว่างใกล้เคียง
                </p>
              </div>
            </div>
          ) : null}

          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  const ctaFooter = checkoutForCurrentLot ? null : (
    <div
      className={
        isPanel
          ? "shrink-0 border-t border-[#E2E8F0] bg-white p-3.5"
          : "mt-5 border-t border-[#E2E8F0] pt-4"
      }
    >
      {isFull ? (
        <button
          type="button"
          disabled
          className="flex h-11 w-full cursor-not-allowed items-center justify-center rounded-xl bg-[#E2E8F0] px-4 text-sm font-bold text-[#64748B]"
        >
          ช่องจอดเต็ม — ไม่สามารถจองได้
        </button>
      ) : isLoadingAuth ? (
        <div
          className="h-11 w-full animate-pulse rounded-xl bg-[#E2E8F0]"
          aria-hidden="true"
        />
      ) : !user ? (
        <div className="space-y-2">
          <Link
            href={loginRedirectHref}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>เข้าสู่ระบบเพื่อจองล่วงหน้า</span>
          </Link>
          <p className="text-center text-[11px] text-[#64748B]">
            ชำระผ่าน Thai QR PromptPay ฟรีค่าธรรมเนียมการจอง
          </p>
        </div>
      ) : vehicles.length === 0 ? (
        <Link
          href="/vehicles"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#163760] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <CarFront className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>เพิ่มป้ายทะเบียนรถก่อนจอง</span>
        </Link>
      ) : (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled={isSubmitting || !selectedPackage || !selectedVehicle}
            onClick={() => void handleCreateBooking()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>กำลังล็อกช่องจอด &amp; สร้าง QR PromptPay...</span>
              </>
            ) : (
              <>
                <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  ยืนยันจอง &amp; ชำระ PromptPay{" "}
                  {selectedPackage
                    ? `(${formatBaht(selectedPackage.totalAmount)})`
                    : ""}
                </span>
              </>
            )}
          </button>
          <p className="flex items-center justify-center gap-1 text-center text-[11px] text-[#059669]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ล็อกช่องจอดทันที 5 นาที • ชำระแล้วซิงก์กล้อง LPR อัตโนมัติ</span>
          </p>
        </div>
      )}
    </div>
  );

  const lotHeader = (
    <div
      className={
        isPanel
          ? "shrink-0 border-b border-[#E2E8F0] px-4 py-3"
          : "border-b border-[#E2E8F0] pb-4"
      }
    >
      {onBackToList ? (
        <button
          type="button"
          onClick={onBackToList}
          className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>กลับไปดูรายการลานจอดทั้งหมด</span>
        </button>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wide text-[#1D4ED8] uppercase">
          จองล่วงหน้า &amp; ชำระ PromptPay
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${statusUI.badgeBgClass} ${statusUI.badgeTextClass} ${statusUI.badgeBorderClass}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${statusUI.dotColorClass}`}
            aria-hidden="true"
          />
          <span>{statusUI.badgeText}</span>
        </span>
      </div>

      <h2
        className={
          isPanel
            ? "mt-1 text-base font-bold leading-snug text-[#0F294A]"
            : "mt-1.5 text-xl font-bold leading-snug text-[#0F294A]"
        }
      >
        {activeLot.name}
      </h2>

      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
        <span className="inline-flex items-center gap-1">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
            aria-hidden="true"
          />
          <span>{activeLot.addressHint}</span>
        </span>
        {distanceLabel ? (
          <span className="font-semibold tabular-nums text-[#0F294A]">
            • {distanceLabel}
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#334155]">
          <span>โซนจอด: {activeLot.defaultZoneLabel}</span>
        </span>

        <div className="flex items-center gap-3">
          {isPanel ? (
            <Link
              href={`/book/${activeLot.id}`}
              className="text-[11px] font-semibold text-[#475569] hover:text-[#1D4ED8] hover:underline"
            >
              หน้าเต็ม
            </Link>
          ) : null}
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <span>นำทาง</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );

  if (isPanel) {
    return (
      <aside
        aria-label={`รายละเอียดและจองล่วงหน้า ${activeLot.name}`}
        className="flex h-full min-h-0 w-full min-w-0 max-w-full flex-col bg-white"
      >
        {lotHeader}
        {bodyContent}
        {ctaFooter}
      </aside>
    );
  }

  return (
    <section
      aria-label={`จองล่วงหน้า ${activeLot.name}`}
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-6"
    >
      {lotHeader}
      <div className="mt-4">{bodyContent}</div>
      {ctaFooter}
    </section>
  );
}
