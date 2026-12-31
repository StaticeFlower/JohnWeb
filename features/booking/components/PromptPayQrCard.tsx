"use client";

import { useCallback, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { ApiClientError, sandboxApi } from "@/lib/api-client";
import type { PaymentTransactionDto } from "@/lib/types";
import { formatBahtDetailed, formatCountdownMmSs } from "../formatters";
import {
  notifyBookingsChanged,
  useCountdown,
  usePaymentPolling,
} from "../hooks/useBookingPolling";
import { buildStandaloneQrSvgMarkup } from "../qr-code";
import { QrCodeSvg } from "./QrCodeSvg";

interface PromptPayQrCardProps {
  payment: PaymentTransactionDto;
  bookingCode?: string;
  title?: string;
  subtitle?: string;
  freeBookingFee?: boolean;
  compact?: boolean;
  onPaid: () => void;
  onExpired?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

export function PromptPayQrCard({
  payment,
  bookingCode,
  title = "สแกนชำระด้วย Thai QR PromptPay",
  subtitle = "เปิดแอปธนาคารใดก็ได้แล้วสแกน QR เพื่อยืนยันสิทธิ์ทันทีโดยไม่ต้องแนบสลิป",
  freeBookingFee = false,
  compact = false,
  onPaid,
  onExpired,
  onCancel,
  cancelLabel = "ยกเลิก / เปลี่ยนรายการ",
}: PromptPayQrCardProps) {
  const [isConfirmingSandbox, setIsConfirmingSandbox] = useState(false);
  const [sandboxError, setSandboxError] = useState<string | null>(null);
  const [paidConfirmed, setPaidConfirmed] = useState(
    payment.status === "PAID",
  );
  const [expiredConfirmed, setExpiredConfirmed] = useState(
    payment.status === "EXPIRED",
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  const { remainingSeconds, isExpired: countdownExpired } = useCountdown(
    paidConfirmed ? null : payment.expiresAt,
  );

  const isExpired = !paidConfirmed && (expiredConfirmed || countdownExpired);
  const isUrgent =
    remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= 60;

  const handlePaidDetected = useCallback(() => {
    setPaidConfirmed(true);
    setSandboxError(null);
    onPaid();
  }, [onPaid]);

  const handleExpiredDetected = useCallback(() => {
    setExpiredConfirmed(true);
    onExpired?.();
  }, [onExpired]);

  const { isChecking } = usePaymentPolling({
    paymentId: payment.id,
    enabled: !paidConfirmed && !isExpired,
    intervalMs: 2000,
    onPaid: handlePaidDetected,
    onExpired: handleExpiredDetected,
  });

  const handleSandboxConfirm = async () => {
    if (isConfirmingSandbox || paidConfirmed || isExpired) return;
    setIsConfirmingSandbox(true);
    setSandboxError(null);
    try {
      await sandboxApi.confirmPromptPay(payment.id);
      setPaidConfirmed(true);
      notifyBookingsChanged();
      onPaid();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถจำลองการชำระเงิน Sandbox ได้ กรุณาลองใหม่อีกครั้ง";
      setSandboxError(msg);
    } finally {
      setIsConfirmingSandbox(false);
    }
  };

  const handleDownloadQr = () => {
    if (typeof window === "undefined") return;
    const svgMarkup = buildStandaloneQrSvgMarkup(payment.qrPayload, "#0F294A");
    const filenameBase = `johnhub-promptpay-${bookingCode ? bookingCode.replace(/[^a-zA-Z0-9-]/g, "") : payment.id.slice(0, 8)}`;

    const triggerBlobDownload = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSavedFeedback(true);
      window.setTimeout(() => setSavedFeedback(false), 2200);
    };

    try {
      const img = new Image();
      const svgBlob = new Blob([svgMarkup], {
        type: "image/svg+xml;charset=utf-8",
      });
      const svgUrl = URL.createObjectURL(svgBlob);

      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = 760;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            triggerBlobDownload(svgBlob, `${filenameBase}.svg`);
            return;
          }

          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Top Thai QR PromptPay navy banner
          ctx.fillStyle = "#0F294A";
          ctx.fillRect(0, 0, canvas.width, 96);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 28px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("THAI QR PAYMENT • PromptPay", 320, 48);
          ctx.font = "500 18px sans-serif";
          ctx.fillStyle = "#CBD5E1";
          ctx.fillText(
            bookingCode ? `John Hub Parking • #${bookingCode}` : "John Hub Parking",
            320,
            78,
          );

          // Draw crisp QR
          ctx.drawImage(img, 96, 128, 448, 448);

          // Footer amount
          ctx.fillStyle = "#0F294A";
          ctx.font = "bold 36px sans-serif";
          ctx.fillText(formatBahtDetailed(payment.amount), 320, 636);
          ctx.fillStyle = "#475569";
          ctx.font = "500 20px sans-serif";
          ctx.fillText("สแกนจ่ายผ่านแอปธนาคารได้ทันที ไม่ต้องแนบสลิป", 320, 680);

          canvas.toBlob((pngBlob) => {
            URL.revokeObjectURL(svgUrl);
            if (pngBlob) {
              triggerBlobDownload(pngBlob, `${filenameBase}.png`);
            } else {
              triggerBlobDownload(svgBlob, `${filenameBase}.svg`);
            }
          }, "image/png");
        } catch {
          URL.revokeObjectURL(svgUrl);
          triggerBlobDownload(svgBlob, `${filenameBase}.svg`);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        triggerBlobDownload(svgBlob, `${filenameBase}.svg`);
      };

      img.src = svgUrl;
    } catch {
      const fallbackBlob = new Blob([svgMarkup], {
        type: "image/svg+xml;charset=utf-8",
      });
      triggerBlobDownload(fallbackBlob, `${filenameBase}.svg`);
    }
  };

  if (paidConfirmed) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#059669] text-white">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-base font-bold text-[#0F294A]">
          ชำระเงิน PromptPay สำเร็จแล้ว!
        </h3>
        <p className="mt-1 text-xs text-[#047857]">
          กำลังพาคุณไปยังบัตรผ่าน LPR อัตโนมัติและซิงก์ทะเบียนเข้ากล้องหน้าลาน...
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-xs">
      {/* Thai QR Payment Header */}
      <div className="bg-[#0F294A] px-4 py-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-[#1D4ED8] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
              THAI QR
            </span>
            <span className="text-xs font-bold tracking-wide text-white">
              PromptPay
            </span>
          </div>

          {!isExpired ? (
            <div
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                isUrgent
                  ? "bg-[#DC2626] text-white"
                  : "bg-white/15 text-[#F8FAFC]"
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {remainingSeconds !== null
                  ? formatCountdownMmSs(remainingSeconds)
                  : "05:00"}
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-bold text-white">
              หมดเวลาแล้ว
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-white">{title}</p>
        {!compact ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#CBD5E1]">
            {subtitle}
          </p>
        ) : null}
      </div>

      {/* Body */}
      <div className={compact ? "space-y-3 p-3.5" : "space-y-4 p-5"}>
        {isExpired ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-center"
          >
            <AlertTriangle
              className="mx-auto h-7 w-7 text-[#DC2626]"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-bold text-[#991B1B]">
              หมดเวลาล็อกช่องจอด 5 นาทีแล้ว
            </p>
            <p className="mt-1 text-xs text-[#B91C1C]">
              ระบบคืนช่องจอดกลับสู่แผนที่อัตโนมัติแล้ว สามารถกดสร้างรายการจองใหม่ได้ทันที
            </p>
            {onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                className="mt-3 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>สร้างรายการจองใหม่</span>
              </button>
            ) : null}
          </div>
        ) : (
          <>
            {/* QR Visual Frame */}
            <div className="flex flex-col items-center">
              <div className="relative rounded-2xl border-2 border-[#E2E8F0] bg-white p-3 shadow-2xs">
                <QrCodeSvg
                  value={payment.qrPayload}
                  size={compact ? 176 : 212}
                  label={`คิวอาร์โค้ด PromptPay ยอด ${formatBahtDetailed(payment.amount)}`}
                />
              </div>

              {/* Amount + Booking Code */}
              <div className="mt-3 text-center">
                <p className="text-[11px] font-medium text-[#64748B]">
                  ยอดชำระสุทธิ {bookingCode ? `• #${bookingCode}` : ""}
                </p>
                <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#0F294A]">
                  {formatBahtDetailed(payment.amount)}
                </p>
                {freeBookingFee ? (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>ฟรีค่าธรรมเนียมการจอง (0.00 บาท)</span>
                  </span>
                ) : null}
              </div>

              {/* Auto polling status */}
              <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-medium text-[#1D4ED8]">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1D4ED8] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1D4ED8]" />
                </span>
                <span>
                  {isChecking
                    ? "กำลังตรวจสอบสถานะการชำระ..."
                    : "รอยืนยันยอดอัตโนมัติทุก 2 วินาที (ไม่ต้องแนบสลิป)"}
                </span>
              </div>
            </div>

            {sandboxError ? (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]"
              >
                {sandboxError}
              </div>
            ) : null}

            {/* Primary Sandbox Test Button + Save QR */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => void handleSandboxConfirm()}
                disabled={isConfirmingSandbox}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
              >
                {isConfirmingSandbox ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>กำลังยืนยันการชำระเงิน Sandbox...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>จำลองสแกนจ่าย PromptPay (Sandbox)</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    !onCancel ? "sm:col-span-2" : ""
                  }`}
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{savedFeedback ? "บันทึกภาพ QR แล้ว!" : "บันทึกภาพ QR"}</span>
                </button>

                {onCancel ? (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="flex h-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {cancelLabel}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-[#059669]"
                aria-hidden="true"
              />
              <span>ช่องจอดถูกล็อกสิทธิ์เฉพาะคุณ 5 นาที • ชำระแล้วซิงก์ LPR ทันที</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
