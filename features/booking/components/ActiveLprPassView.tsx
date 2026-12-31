"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarClock,
  Camera,
  CarFront,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageSquareText,
  Navigation,
  PlusCircle,
  QrCode,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useSession } from "@/features/auth/hooks/useSession";
import { ThaiLicensePlateVisual } from "@/features/vehicles/components/ThaiLicensePlateVisual";
import { notificationsHistoryApi } from "@/lib/api-client";
import type { BookingPassDto, NotificationLogItem } from "@/lib/types";
import {
  formatBahtDetailed,
  formatBookingTimeWindow,
  formatPackageLabel,
  formatThaiTime,
  formatThaiTimeWithSeconds,
  maskThaiPhone,
} from "../formatters";
import {
  notifyBookingsChanged,
  useBookingPass,
} from "../hooks/useBookingPolling";
import { DemoLprGateSimulator } from "./DemoLprGateSimulator";
import { JourneyStepTracker } from "./JourneyStepTracker";
import {
  BookingReceiptModal,
  ExtendBookingModal,
  OverstayPaymentModal,
  SwitchVehicleModal,
} from "./PassActionModals";
import { PromptPayQrCard } from "./PromptPayQrCard";
import { QrCodeSvg } from "./QrCodeSvg";

interface ActiveLprPassViewProps {
  bookingId: string;
}

function PassLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="กำลังโหลดบัตรผ่าน LPR อัตโนมัติ"
      className="space-y-5"
    >
      <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="h-56 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-40 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
        <div className="space-y-5 lg:col-span-5">
          <div className="h-52 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    </div>
  );
}

function getHeaderBannerConfig(booking: BookingPassDto) {
  if (booking.status === "OVERSTAY") {
    return {
      containerClass:
        "border-[#F59E0B] bg-gradient-to-r from-[#B45309] to-[#D97706] text-white",
      badgeText: "OVERSTAY • เกินเวลาจอง",
      title: "จอดเกินเวลาที่จองไว้ — ชำระส่วนต่างก่อนขับออก",
      subtitle:
        "ไม้กั้นขาออกรอการยืนยันยอดส่วนต่าง PromptPay เพื่อขยายสิทธิ์ออกลานอัตโนมัติ",
    };
  }

  if (booking.status === "COMPLETED") {
    return {
      containerClass:
        "border-[#059669] bg-gradient-to-r from-[#0F294A] to-[#1E3A5F] text-white",
      badgeText: "COMPLETED • เสร็จสิ้น",
      title: "ขับออกไม้กั้นเรียบร้อย — ขอบคุณที่ใช้บริการ John Hub",
      subtitle:
        "เคลียร์ยอดครบถ้วนและลบทะเบียนออกจาก Temporary Whitelist เรียบร้อยแล้ว",
    };
  }

  if (booking.status === "ACTIVE_IN_LOT") {
    return {
      containerClass:
        "border-[#1D4ED8] bg-gradient-to-r from-[#0F294A] via-[#1E3A8A] to-[#1D4ED8] text-white",
      badgeText: "ACTIVE IN LOT • กำลังจอดในลาน",
      title: "กล้อง LPR ยืนยันทะเบียนขาเข้าแล้ว • กำลังจอดในลาน",
      subtitle:
        "เมื่อทำธุระเสร็จสามารถขับรถออกหน้าไม้กั้นได้ทันที หรือกดต่อเวลาจอดล่วงหน้าได้ตลอด",
    };
  }

  if (booking.status === "HOLD") {
    return {
      containerClass:
        "border-[#1D4ED8] bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white",
      badgeText: "HOLD • ล็อกช่องจอดชั่วคราว 5 นาที",
      title: "รอชำระเงิน Thai QR PromptPay เพื่อเปิดใช้งานบัตรผ่าน LPR",
      subtitle:
        "ช่องจอดถูกล็อกสิทธิ์เฉพาะคุณแล้ว สแกนจ่ายภายในเวลาเพื่อซิงก์กล้อง LPR ทันที",
    };
  }

  if (booking.status === "EXPIRED" || booking.status === "CANCELLED") {
    return {
      containerClass: "border-[#CBD5E1] bg-[#334155] text-white",
      badgeText: booking.status === "EXPIRED" ? "EXPIRED • หมดอายุ" : "CANCELLED",
      title: "รายการจองนี้หมดอายุแล้ว",
      subtitle:
        "ระบบคืนช่องจอดกลับสู่แผนที่อัตโนมัติ คุณสามารถค้นหาและจองช่องจอดใหม่ได้ทันที",
    };
  }

  // Default PAID
  return {
    containerClass:
      "border-[#059669] bg-gradient-to-r from-[#047857] to-[#059669] text-white",
    badgeText:
      booking.lprSyncStatus === "SYNCED"
        ? "ACTIVE WHITELIST • พร้อมเข้าจอด"
        : "PAID • กำลังซิงก์ LPR",
    title:
      booking.lprSyncStatus === "SYNCED"
        ? "จองสำเร็จ & ซิงก์เข้ากล้อง LPR แล้ว"
        : "จองสำเร็จ & ชำระเงินแล้ว (กำลังซิงก์กล้อง LPR)",
    subtitle:
      booking.lprSyncStatus === "SYNCED"
        ? "ขับถึงหน้าไม้กั้น กล้อง LPR จะอ่านป้ายทะเบียนและเปิดให้ใน 1 วินาทีโดยไม่ต้องลดกระจก"
        : "ระบบกำลังส่งป้ายทะเบียนเข้ากล้องหน้าลาน และคุณสามารถใช้ Backup QR สำรองได้ตลอดเวลา",
  };
}

function getNotificationEventLabel(eventType: NotificationLogItem["eventType"]) {
  switch (eventType) {
    case "PRE_EXPIRY_15M":
      return "เตือนก่อนหมดเวลา 15 นาที";
    case "OVERSTAY_ALERT":
      return "แจ้งบิลจอดเกินเวลา (Overstay)";
    case "PAYMENT_RECEIPT":
      return "ออกใบเสร็จรับเงิน (e-Receipt)";
    default:
      return eventType;
  }
}

function getChannelLabel(channel: NotificationLogItem["channel"]) {
  switch (channel) {
    case "SMS":
      return "SMS";
    case "WEB":
      return "หน้าเว็บ";
    case "EMAIL":
      return "อีเมล";
    default:
      return channel;
  }
}

export function ActiveLprPassView({ bookingId }: ActiveLprPassViewProps) {
  const { user, isLoading: isSessionLoading } = useSession();
  const { booking, isLoading, isRefreshing, error, refresh } = useBookingPass(
    bookingId,
    Boolean(user),
  );

  const [notifications, setNotifications] = useState<NotificationLogItem[]>([]);
  const [copiedCode, setCopiedCode] = useState<"booking" | "backup" | null>(
    null,
  );
  const [activeModal, setActiveModal] = useState<
    "extend" | "overstay" | "switch" | "receipt" | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const items = await notificationsHistoryApi.listNotifications();
      setNotifications(items.filter((item) => item.bookingId === bookingId));
    } catch {
      // Non-critical feed; keep existing list
    }
  }, [user, bookingId]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    notificationsHistoryApi
      .listNotifications()
      .then((items) => {
        if (!active) return;
        setNotifications(items.filter((item) => item.bookingId === bookingId));
      })
      .catch(() => {
        // Silent fallback
      });
    return () => {
      active = false;
    };
  }, [user, bookingId, booking?.status, booking?.updatedAt]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleCopy = (value: string, kind: "booking" | "backup") => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      setCopiedCode(kind);
      window.setTimeout(() => setCopiedCode(null), 1800);
    }
  };

  const handleRefreshAll = useCallback(async () => {
    await refresh();
    await fetchNotifications();
  }, [refresh, fetchNotifications]);

  if (isSessionLoading || (Boolean(user) && isLoading)) {
    return <PassLoadingSkeleton />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-4 sm:py-8">
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#1D4ED8]">
            <QrCode className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0F294A]">
            เข้าสู่ระบบเพื่อเปิดบัตรผ่าน LPR อัตโนมัติ
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            บัตรผ่าน LPR และ QR สำรองผูกกับบัญชีเจ้าของรถเพื่อความปลอดภัย
            กรุณายืนยันตัวตนด้วยเบอร์มือถือ (SMS OTP)
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={`/login?next=${encodeURIComponent(`/bookings/${bookingId}`)}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <span>เข้าสู่ระบบเพื่อดูบัตรผ่าน</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-semibold text-[#0F294A] hover:bg-[#F8FAFC]"
            >
              กลับไปหน้าแผนที่
            </Link>
          </div>
        </section>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-xl py-4 sm:py-8">
        <section
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-white p-6 text-center shadow-xs sm:p-8"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-[#0F294A]">
            ไม่พบข้อมูลบัตรผ่าน LPR นี้
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            {error ?? "รายการจองนี้อาจไม่มีอยู่ในระบบหรือไม่ได้อยู่ในบัญชีของคุณ"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลองโหลดใหม่</span>
            </button>
            <Link
              href="/bookings"
              className="inline-flex h-10 items-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F294A] hover:bg-[#F8FAFC]"
            >
              ดูการจองทั้งหมดของฉัน
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const banner = getHeaderBannerConfig(booking);
  const lotName = booking.lot?.name ?? booking.lotName ?? "ลานจอดรถ John Hub";
  const lotArea =
    booking.lot?.addressHint ??
    booking.lotAddressHint ??
    booking.lot?.areaName ??
    booking.lotAreaName ??
    "ย่านสีลม–สาทร กรุงเทพฯ";
  const lat = booking.lot?.lat ?? booking.lotLat;
  const lng = booking.lot?.lng ?? booking.lotLng;
  const googleMapsUrl =
    typeof lat === "number" && typeof lng === "number"
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lotName)}`;

  const totalPaid =
    booking.totalAmount ??
    booking.baseAmount +
      booking.bookingFee +
      booking.extendedAmount +
      booking.overstayAmount;

  const canExtend =
    booking.canExtend ??
    (booking.status === "PAID" || booking.status === "ACTIVE_IN_LOT");
  const canSwitch = booking.status === "PAID" && Boolean(booking.canSwitchVehicle);
  const canViewReceipt =
    booking.status !== "HOLD" &&
    booking.status !== "EXPIRED" &&
    booking.status !== "CANCELLED";

  const unpaidOverstayAmount =
    booking.overstayEstimate?.unpaidAmount ??
    booking.overstayEstimate?.amount ??
    booking.overstayAmount;
  const overstayHours = booking.overstayEstimate?.overstayHours ?? 1;

  const maskedPhone = maskThaiPhone(user.phoneNumber);

  return (
    <div className="w-full min-w-0 max-w-full space-y-5">
      {/* Top Breadcrumb + Quick Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href="/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#1D4ED8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>กลับไปรายการจองของฉัน</span>
        </Link>

        <button
          type="button"
          onClick={() => void handleRefreshAll()}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-[#1D4ED8]" : ""}`}
            aria-hidden="true"
          />
          <span>อัปเดตสถานะล่าสุด</span>
        </button>
      </div>

      {/* Live Toast Feedback */}
      {toastMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-[#065F46]"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#059669]"
            aria-hidden="true"
          />
          <span>{toastMessage}</span>
        </div>
      ) : null}

      {/* Emerald / Status Hero Header Banner */}
      <header
        className={`rounded-2xl border p-5 shadow-xs sm:p-6 ${banner.containerClass}`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wide uppercase backdrop-blur-xs">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{banner.badgeText}</span>
            </span>
            <h1 className="text-xl font-bold leading-snug sm:text-2xl">
              {banner.title}
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-white/90 sm:text-sm">
              {banner.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 flex-row items-center justify-between gap-2 rounded-xl bg-black/15 px-3.5 py-2.5 sm:flex-col sm:items-end">
            <span className="text-[11px] font-medium text-white/80">
              รหัสการจอง (Booking Code)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-wide tabular-nums">
                #{booking.bookingCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(booking.bookingCode, "booking")}
                aria-label="คัดลอกรหัสการจอง"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25"
              >
                {copiedCode === "booking" ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Pending HOLD Payment Recovery Banner */}
      {booking.status === "HOLD" &&
      booking.latestPayment &&
      booking.latestPayment.status === "PENDING" ? (
        <section className="mx-auto max-w-md">
          <PromptPayQrCard
            payment={booking.latestPayment}
            bookingCode={booking.bookingCode}
            freeBookingFee={booking.bookingFee === 0}
            onPaid={() => {
              notifyBookingsChanged();
              void handleRefreshAll();
              showToast("ชำระเงินสำเร็จ! ระบบกำลังซิงก์ทะเบียนเข้ากล้อง LPR แล้ว");
            }}
          />
        </section>
      ) : null}

      {/* Prominent Overstay Settlement Banner */}
      {booking.status === "OVERSTAY" ? (
        <section
          role="alert"
          className="rounded-2xl border-2 border-[#F59E0B] bg-[#FFFBEB] p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D97706] text-white">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#92400E]">
                  มียอดค้างชำระค่าจอดเกินเวลา (Overstay)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#B45309]">
                  เกินกำหนดประมาณ{" "}
                  <strong className="tabular-nums">{overstayHours} ชม.</strong>{" "}
                  {unpaidOverstayAmount > 0 ? (
                    <>
                      • ยอดประมาณ{" "}
                      <strong className="tabular-nums">
                        {formatBahtDetailed(unpaidOverstayAmount)}
                      </strong>
                    </>
                  ) : null}{" "}
                  — สแกนชำระ PromptPay เพื่อปลดล็อกไม้กั้นขาออกอัตโนมัติทันที
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal("overstay")}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
            >
              <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>ชำระค่าจอดเกินเวลา (PromptPay)</span>
            </button>
          </div>
        </section>
      ) : null}

      {/* Main 2-Column Responsive Workspace (Desktop 02 / Mobile 03) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Hero License Plate + Journey Tracker + 2x2 Details + Actions */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {/* Hero Thai License Plate & Live LPR Sync Status */}
          <section
            aria-label="ป้ายทะเบียนและสถานะซิงก์กล้อง LPR"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-5">
                <ThaiLicensePlateVisual
                  plateNumber={booking.plateSnapshot}
                  province={booking.province}
                  size="lg"
                />
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-semibold tracking-wide text-[#64748B] uppercase">
                    บัตรผ่านเข้า–ออกด้วยกล้องอ่านป้ายทะเบียน (LPR)
                  </p>
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    {booking.plateSnapshot} • {booking.province}
                  </h2>

                  {/* Live LPR Sync Pill */}
                  {booking.lprSyncStatus === "SYNCED" ? (
                    <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#059669] sm:justify-start">
                      <span
                        className="relative flex h-2 w-2 shrink-0"
                        aria-hidden="true"
                      >
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
                      </span>
                      <span>
                        Active Whitelist • กล้อง LPR ขาเข้า-ขาออกพร้อมเปิดไม้กั้น
                      </span>
                    </div>
                  ) : booking.lprSyncStatus === "FAILED" ? (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#DC2626]">
                      <AlertTriangle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>ซิงก์กล้องขัดข้อง • ใช้ Backup QR หน้าป้อมแทนได้ทันที</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#B45309]">
                      <span
                        className="h-2 w-2 animate-pulse rounded-full bg-[#D97706]"
                        aria-hidden="true"
                      />
                      <span>กำลังซิงก์กล้อง LPR... (รองรับ Backup QR ทันที)</span>
                    </div>
                  )}

                  <p className="text-[11px] text-[#64748B] tabular-nums">
                    {booking.syncedAt
                      ? `ซิงก์เข้ากล้อง LPR สำเร็จเมื่อ ${formatThaiTimeWithSeconds(booking.syncedAt)}`
                      : "ระบบกำลังเชื่อมต่อ Bridge หน้าลาน (อัปเดตอัตโนมัติทุก 3 วินาที)"}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3-Step Visual Journey Tracker */}
          <JourneyStepTracker booking={booking} />

          {/* 2x2 Lot Details Grid */}
          <section
            aria-label="รายละเอียดการจองและลานจอดรถ"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
          >
            <h2 className="text-sm font-bold text-[#0F294A]">
              รายละเอียดจุดจอดและสิทธิ์การเข้าจอด
            </h2>

            <dl className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <span>ลานจอดรถ</span>
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#0F294A]">
                  {lotName}
                </dd>
                <dd className="mt-0.5 text-xs text-[#64748B]">{lotArea}</dd>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <CalendarClock
                    className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <span>ช่วงเวลาที่จอง</span>
                </dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#0F294A]">
                  {formatBookingTimeWindow(booking.startTime, booking.endTime)}
                </dd>
                <dd className="mt-0.5 text-xs text-[#64748B]">
                  แพ็กเกจ {formatPackageLabel(booking.packageType)}
                </dd>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <Clock
                    className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                    aria-hidden="true"
                  />
                  <span>สิทธิ์เข้าช้า (Grace Period)</span>
                </dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#0F294A]">
                  เข้าช้าได้ถึง {formatThaiTime(booking.graceUntil)} น.
                </dd>
                <dd className="mt-0.5 text-xs text-[#059669]">
                  กันช่องจอดไว้ให้ +20 นาทีจากเวลาเริ่ม
                </dd>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <Camera
                    className="h-3.5 w-3.5 shrink-0 text-[#0F294A]"
                    aria-hidden="true"
                  />
                  <span>โซนจอดรับประกัน</span>
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#0F294A]">
                  {booking.zoneLabel}
                </dd>
                <dd className="mt-0.5 text-xs text-[#64748B]">
                  เข้า–ออกอัตโนมัติผ่านกล้อง LPR เดิม
                </dd>
              </div>
            </dl>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 print:hidden">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>เปิดนำทาง Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                disabled={!canExtend}
                onClick={() => setActiveModal("extend")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] bg-[#EFF6FF] px-4 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
              >
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ต่อเวลาจอด (+1 ชม.)</span>
              </button>

              <button
                type="button"
                disabled={!canSwitch}
                onClick={() => setActiveModal("switch")}
                title={
                  canSwitch
                    ? "สลับป้ายทะเบียนรถได้ฟรี"
                    : "สลับรถได้เฉพาะก่อนเวลาเริ่มจอดอย่างน้อย 15 นาที และยังไม่ได้เข้าลาน"
                }
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
              >
                <CarFront className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>สลับรถ</span>
              </button>

              <button
                type="button"
                disabled={!canViewReceipt}
                onClick={() => setActiveModal("receipt")}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
              >
                <ReceiptText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>ดูใบเสร็จ</span>
              </button>
            </div>

            {!canSwitch && booking.status === "PAID" ? (
              <p className="mt-2.5 text-[11px] text-[#64748B]">
                หมายเหตุ: ปุ่มสลับรถเปิดใช้งานเฉพาะเมื่อเหลือก่อนเวลาเริ่มจอดอย่างน้อย
                15 นาที
              </p>
            ) : null}
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Payment Summary + Backup QR + Web & SMS Alerts + Demo Simulator */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          {/* Payment Summary Card */}
          <section
            aria-label="สรุปยอดชำระเงิน"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F294A]">
                สรุปการชำระเงิน
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                <span>Thai QR PromptPay</span>
              </span>
            </div>

            <div className="mt-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#475569]">
                <span>ค่าจอดล่วงหน้า ({formatPackageLabel(booking.packageType)})</span>
                <span className="font-semibold tabular-nums text-[#0F294A]">
                  {formatBahtDetailed(booking.baseAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#475569]">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[#059669]"
                    aria-hidden="true"
                  />
                  <span>ค่าธรรมเนียมการจอง</span>
                </span>
                <span className="font-bold tabular-nums text-[#059669]">
                  {booking.bookingFee === 0
                    ? "ฟรี (0.00 บาท)"
                    : formatBahtDetailed(booking.bookingFee)}
                </span>
              </div>

              {booking.extendedAmount > 0 ? (
                <div className="flex items-center justify-between text-[#475569]">
                  <span>ค่าต่อเวลาจอดเพิ่มเติม</span>
                  <span className="font-semibold tabular-nums text-[#0F294A]">
                    {formatBahtDetailed(booking.extendedAmount)}
                  </span>
                </div>
              ) : null}

              {booking.overstayAmount > 0 ? (
                <div className="flex items-center justify-between text-[#B45309]">
                  <span>ค่าจอดเกินเวลา (Overstay)</span>
                  <span className="font-semibold tabular-nums">
                    {formatBahtDetailed(booking.overstayAmount)}
                  </span>
                </div>
              ) : null}

              <div className="my-2 h-px bg-[#E2E8F0]" />

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#0F294A]">
                  ยอดชำระรวมทั้งหมด
                </span>
                <span className="text-lg font-bold tabular-nums text-[#1D4ED8]">
                  {formatBahtDetailed(totalPaid)}
                </span>
              </div>
            </div>
          </section>

          {/* Backup QR Card (Always visible per SPEC-lpr-sync.md) */}
          <section
            aria-label="QR สำรองและรหัสยืนยันหน้าป้อม"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">
                  QR สำรอง (Fallback Verification)
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  กรณีฝนตกหนัก ป้ายทะเบียนเลอะ หรือกล้อง LPR อ่านไม่ชัด
                </p>
              </div>
              <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#334155]">
                พร้อมใช้เสมอ
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 shadow-2xs">
                <QrCodeSvg
                  value={booking.backupQrToken}
                  size={168}
                  label={`QR สำรองสำหรับรหัส ${booking.backupCode}`}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-medium text-[#475569]">
                  รหัสยืนยันสำรอง:
                </span>
                <span className="rounded-lg bg-[#0F294A] px-3 py-1 font-mono text-base font-bold tracking-wider tabular-nums text-white">
                  {booking.backupCode}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(booking.backupCode, "backup")}
                  aria-label="คัดลอกรหัสยืนยันสำรอง"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F1F5F9]"
                >
                  {copiedCode === "backup" ? (
                    <Check
                      className="h-3.5 w-3.5 text-[#059669]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <p className="mt-2 text-center text-[11px] leading-relaxed text-[#64748B]">
                แสดง QR นี้หรือแจ้งรหัส{" "}
                <strong className="text-[#0F294A]">{booking.backupCode}</strong>{" "}
                ให้เจ้าหน้าที่หน้าป้อมเพื่อเปิดไม้กั้นเข้า–ออกได้ทันที
              </p>
            </div>
          </section>

          {/* Web & SMS Overstay Notification Card */}
          <section
            aria-label="การแจ้งเตือนทาง SMS และหน้าเว็บ"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">
                    แจ้งเตือนทาง SMS &amp; หน้าเว็บ
                  </h2>
                  <p className="text-[11px] text-[#64748B]">
                    เบอร์รับแจ้งเตือน:{" "}
                    <strong className="tabular-nums text-[#0F294A]">
                      {maskedPhone}
                    </strong>
                  </p>
                </div>
              </div>
              <Link
                href="/account"
                className="shrink-0 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
              >
                ตั้งค่า
              </Link>
            </div>

            <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155]">
              <p className="leading-relaxed">
                ระบบจะแจ้งเตือนล่วงหน้า <strong>15 นาทีก่อนครบเวลา</strong> และส่ง
                SMS พร้อมลิงก์จ่าย PromptPay ทันทีหากจอดเกินเวลา
                (ไม่จำเป็นต้องติดตั้งแอปเพิ่มเติม)
              </p>
            </div>

            {notifications.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {notifications.slice(0, 4).map((log) => (
                  <li
                    key={log.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 font-bold text-[#0F294A]">
                        <MessageSquareText
                          className="h-3.5 w-3.5 text-[#1D4ED8]"
                          aria-hidden="true"
                        />
                        <span>{getNotificationEventLabel(log.eventType)}</span>
                      </span>
                      <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                        {getChannelLabel(log.channel)} •{" "}
                        {log.status === "SENT"
                          ? "ส่งแล้ว"
                          : log.status === "SKIPPED_BY_PREF"
                            ? "ปิดรับแจ้งเตือน"
                            : "ไม่สำเร็จ"}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-[#475569] break-words">
                      {log.payloadText}
                    </p>
                    <p className="mt-1 text-[10px] text-[#64748B] tabular-nums">
                      ผู้รับ: {log.recipient} •{" "}
                      {formatThaiTimeWithSeconds(log.sentAt ?? log.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[11px] text-[#64748B]">
                บันทึกการแจ้งเตือนสำหรับใบจองนี้จะปรากฏที่นี่ทันทีเมื่อมีการส่ง
                SMS หรือใบเสร็จ
              </p>
            )}
          </section>

          {/* Subtle Collapsible Demo LPR Gate Simulator */}
          <div className="print:hidden">
            <DemoLprGateSimulator
              booking={booking}
              onSimulated={handleRefreshAll}
            />
          </div>
        </div>
      </div>

      {/* Action Modals */}
      {activeModal === "extend" ? (
        <ExtendBookingModal
          booking={booking}
          onClose={() => setActiveModal(null)}
          onExtended={async () => {
            await handleRefreshAll();
            notifyBookingsChanged();
            showToast(
              "ต่อเวลาจอดสำเร็จ! ขยายสิทธิ์ Whitelist กล้อง LPR และเลื่อนเวลาแจ้งเตือนแล้ว",
            );
          }}
        />
      ) : null}

      {activeModal === "overstay" ? (
        <OverstayPaymentModal
          booking={booking}
          onClose={() => setActiveModal(null)}
          onSettled={async () => {
            await handleRefreshAll();
            notifyBookingsChanged();
            showToast(
              "ชำระค่าจอดเกินเวลาสำเร็จ! ไม้กั้นขาออกพร้อมเปิดให้อัตโนมัติแล้ว",
            );
          }}
        />
      ) : null}

      {activeModal === "switch" ? (
        <SwitchVehicleModal
          booking={booking}
          onClose={() => setActiveModal(null)}
          onSwitched={async () => {
            await handleRefreshAll();
            notifyBookingsChanged();
            showToast(
              "สลับป้ายทะเบียนรถสำเร็จ! ระบบส่งคำสั่งอัปเดต Whitelist กล้อง LPR แล้ว",
            );
          }}
        />
      ) : null}

      {activeModal === "receipt" ? (
        <BookingReceiptModal
          bookingId={booking.id}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}
