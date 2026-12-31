"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { ApiClientError, sandboxApi } from "@/lib/api-client";
import type { BookingPassDto } from "@/lib/types";
import { notifyBookingsChanged } from "../hooks/useBookingPolling";

interface DemoLprGateSimulatorProps {
  booking: BookingPassDto;
  onSimulated: () => Promise<void>;
}

type SimulatorAction = "sync" | "entry" | "exit" | "overstay";

interface SimulatorFeedback {
  tone: "success" | "warning" | "error";
  title: string;
  detail: string;
}

export function DemoLprGateSimulator({
  booking,
  onSimulated,
}: DemoLprGateSimulatorProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [busyAction, setBusyAction] = useState<SimulatorAction | null>(null);
  const [feedback, setFeedback] = useState<SimulatorFeedback | null>(null);

  const isTerminal =
    booking.status === "COMPLETED" ||
    booking.status === "EXPIRED" ||
    booking.status === "CANCELLED";

  const runAction = async (action: SimulatorAction) => {
    if (busyAction) return;
    setBusyAction(action);
    setFeedback(null);

    try {
      if (action === "sync") {
        const res = await sandboxApi.syncLprNow(booking.lotId);
        await onSimulated();
        notifyBookingsChanged();
        setFeedback({
          tone: "success",
          title: `ซิงก์ Whitelist สำเร็จ (${res.syncedCount} รายการ)`,
          detail: `กล้อง LPR หน้าลานอัปเดตทะเบียน ${booking.plateSnapshot} เป็น Active Whitelist แล้ว`,
        });
        return;
      }

      if (action === "entry") {
        const res = await sandboxApi.triggerLprEvent(booking.lotId, {
          bookingId: booking.id,
          direction: "ENTRY",
        });
        await onSimulated();
        notifyBookingsChanged();
        setFeedback({
          tone: res.allowGateOpen ? "success" : "warning",
          title: res.allowGateOpen
            ? "กล้อง LPR ขาเข้าเปิดไม้กั้นสำเร็จ (WHITELIST_OK)"
            : `กล้องขาเข้าปฏิเสธการเปิดไม้กั้น (${res.reason})`,
          detail: res.allowGateOpen
            ? `ทะเบียน ${booking.plateSnapshot} ขับเข้าลานเรียบร้อย สถานะเปลี่ยนเป็น ACTIVE_IN_LOT`
            : "ตรวจสอบสถานะการจองหรือช่วง Grace Period ก่อนลองใหม่อีกครั้ง",
        });
        return;
      }

      if (action === "exit") {
        const res = await sandboxApi.triggerLprEvent(booking.lotId, {
          bookingId: booking.id,
          direction: "EXIT",
          simulateOverstay: false,
        });
        await onSimulated();
        notifyBookingsChanged();
        setFeedback({
          tone: res.allowGateOpen ? "success" : "warning",
          title: res.allowGateOpen
            ? "กล้อง LPR ขาออกเปิดไม้กั้นเรียบร้อย (COMPLETED)"
            : `ไม้กั้นขาออกยังไม่อนุญาตให้เปิด (${res.reason})`,
          detail: res.allowGateOpen
            ? "คืนช่องจอดสู่แผนที่สด และส่งคำสั่งลบทะเบียนชั่วคราว (REMOVE_WHITELIST) แล้ว"
            : "หากมียอดค้างชำระ Overstay กรุณาชำระด้วย PromptPay ด้านบนก่อนขับออก",
        });
        return;
      }

      const res = await sandboxApi.triggerLprEvent(booking.lotId, {
        bookingId: booking.id,
        direction: "EXIT",
        simulateOverstay: true,
      });
      await onSimulated();
      notifyBookingsChanged();
      setFeedback({
        tone: res.allowGateOpen ? "success" : "warning",
        title: res.allowGateOpen
          ? "เปิดไม้กั้นขาออกแล้ว (ชำระส่วนต่างครบถ้วน)"
          : `ตรวจพบการจอดเกินเวลา (${res.reason})`,
        detail: res.allowGateOpen
          ? "ยอดส่วนต่างถูกเคลียร์เรียบร้อยแล้ว"
          : "ไม้กั้นขาออกชะลอการเปิดและส่งแจ้งเตือน Web & SMS พร้อมปุ่มจ่าย PromptPay ทันที",
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถเรียกใช้งานตัวจำลองกล้อง LPR ได้ กรุณาตรวจสอบเซิร์ฟเวอร์";
      setFeedback({
        tone: "error",
        title: "จำลองเหตุการณ์ไม่สำเร็จ",
        detail: msg,
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <section
      aria-label="แผงจำลองกล้อง LPR หน้าไม้กั้น"
      className="overflow-hidden rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F294A] text-white">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#0F294A]">
              แผงจำลองกล้อง LPR หน้าไม้กั้น (Demo Simulator)
            </p>
            <p className="truncate text-[11px] text-[#64748B]">
              ทดสอบวงจรซิงก์ Whitelist → ขับเข้า → ขับออก / Overstay แบบสด
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-[#E2E8F0]">
          <span>{isOpen ? "ซ่อน" : "เปิด"}</span>
          {isOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </button>

      {isOpen ? (
        <div className="space-y-3 border-t border-dashed border-[#CBD5E1] px-4 py-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={busyAction !== null || booking.status === "HOLD"}
              onClick={() => void runAction("sync")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F294A] transition-colors hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busyAction === "sync" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>ซิงก์ Whitelist ทันที</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null || booking.status !== "PAID"}
              onClick={() => void runAction("entry")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busyAction === "entry" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>จำลองรถขับเข้า (ENTRY)</span>
            </button>

            <button
              type="button"
              disabled={
                busyAction !== null ||
                isTerminal ||
                (booking.status !== "ACTIVE_IN_LOT" &&
                  booking.status !== "OVERSTAY")
              }
              onClick={() => void runAction("exit")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busyAction === "exit" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>จำลองรถขับออกปกติ (EXIT)</span>
            </button>

            <button
              type="button"
              disabled={
                busyAction !== null ||
                isTerminal ||
                booking.status !== "ACTIVE_IN_LOT"
              }
              onClick={() => void runAction("overstay")}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busyAction === "overstay" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>จำลองออกเกินเวลา (OVERSTAY)</span>
            </button>
          </div>

          {feedback ? (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.tone === "success"
                  ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]"
                  : feedback.tone === "warning"
                    ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                    : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              }`}
            >
              {feedback.tone === "success" ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                  aria-hidden="true"
                />
              ) : feedback.tone === "warning" ? (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="font-bold">{feedback.title}</p>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  {feedback.detail}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-[#64748B]">
              ลำดับทดสอบแนะนำ: กด <strong>ซิงก์ Whitelist ทันที</strong> →{" "}
              <strong>ขับเข้า (ENTRY)</strong> →{" "}
              <strong>ขับออกปกติ (EXIT)</strong> หรือทดสอบ{" "}
              <strong>ออกเกินเวลา (OVERSTAY)</strong> เพื่อดูบิล PromptPay
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
