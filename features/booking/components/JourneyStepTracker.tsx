"use client";

import { AlertTriangle, Check, Clock, LogOut, ShieldCheck } from "lucide-react";
import type { BookingPassDto } from "@/lib/types";
import { formatThaiTime } from "../formatters";

interface JourneyStepTrackerProps {
  booking: BookingPassDto;
}

type StepVisualState = "completed" | "current" | "warning" | "upcoming";

export function JourneyStepTracker({ booking }: JourneyStepTrackerProps) {
  const { status, enteredAt, exitedAt, graceUntil } = booking;

  const step1State: StepVisualState =
    status === "HOLD"
      ? "current"
      : status === "EXPIRED" || status === "CANCELLED"
        ? "warning"
        : "completed";

  const step2State: StepVisualState =
    status === "ACTIVE_IN_LOT" || status === "OVERSTAY" || status === "COMPLETED"
      ? "completed"
      : status === "PAID"
        ? "current"
        : "upcoming";

  const step3State: StepVisualState =
    status === "COMPLETED"
      ? "completed"
      : status === "OVERSTAY"
        ? "warning"
        : status === "ACTIVE_IN_LOT"
          ? "current"
          : "upcoming";

  const steps: Array<{
    number: number;
    title: string;
    detail: string;
    state: StepVisualState;
  }> = [
    {
      number: 1,
      title: "ชำระเงินแล้ว",
      detail:
        status === "HOLD"
          ? "รอชำระ PromptPay"
          : status === "EXPIRED" || status === "CANCELLED"
            ? "รายการไม่สำเร็จ"
            : "ยืนยันสิทธิ์ฟรีค่าจอง",
      state: step1State,
    },
    {
      number: 2,
      title: "ขับเข้าไม้กั้น",
      detail: enteredAt
        ? `เข้าลาน ${formatThaiTime(enteredAt)} น.`
        : status === "PAID"
          ? `เข้าช้าได้ถึง ${formatThaiTime(graceUntil)} น.`
          : "รอกล้อง LPR ขาเข้า",
      state: step2State,
    },
    {
      number: 3,
      title: "ขับออกไร้บัตร",
      detail: exitedAt
        ? `ออกลาน ${formatThaiTime(exitedAt)} น.`
        : status === "OVERSTAY"
          ? "เกินเวลา — ชำระก่อนออก"
          : status === "ACTIVE_IN_LOT"
            ? "ขับออกได้เมื่อเสร็จธุระ"
            : "เปิดไม้กั้นอัตโนมัติ",
      state: step3State,
    },
  ];

  const getCircleClass = (state: StepVisualState) => {
    switch (state) {
      case "completed":
        return "border-[#059669] bg-[#059669] text-white";
      case "current":
        return "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] ring-4 ring-[#1D4ED8]/15";
      case "warning":
        return "border-[#D97706] bg-[#FFFBEB] text-[#D97706] ring-4 ring-[#D97706]/15";
      default:
        return "border-[#CBD5E1] bg-white text-[#94A3B8]";
    }
  };

  const connector1Active = step1State === "completed";
  const connector2Active = step2State === "completed";

  return (
    <section
      aria-label="ขั้นตอนการใช้งานบัตรผ่าน LPR"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#0F294A]">
          สถานะการเข้า–ออกลาน (3 ขั้นตอนไร้บัตร)
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#334155]">
          {status === "COMPLETED" ? (
            <>
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#059669]"
                aria-hidden="true"
              />
              <span>เสร็จสิ้นครบ 3 ขั้นตอน</span>
            </>
          ) : status === "OVERSTAY" ? (
            <>
              <AlertTriangle
                className="h-3.5 w-3.5 text-[#D97706]"
                aria-hidden="true"
              />
              <span>รอชำระส่วนต่าง Overstay</span>
            </>
          ) : status === "ACTIVE_IN_LOT" ? (
            <>
              <LogOut
                className="h-3.5 w-3.5 text-[#1D4ED8]"
                aria-hidden="true"
              />
              <span>กำลังจอดในลาน</span>
            </>
          ) : (
            <>
              <Clock className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>พร้อมขับเข้าหน้าไม้กั้น</span>
            </>
          )}
        </span>
      </div>

      {/* Horizontal 3-step tracker (responsive without horizontal overflow on 390px) */}
      <ol className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-4">
        {/* Connector Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-[16.66%] left-[16.66%] flex h-0.5"
        >
          <div
            className={`h-full flex-1 transition-colors ${
              connector1Active ? "bg-[#059669]" : "bg-[#E2E8F0]"
            }`}
          />
          <div
            className={`h-full flex-1 transition-colors ${
              connector2Active
                ? status === "OVERSTAY"
                  ? "bg-[#D97706]"
                  : "bg-[#059669]"
                : "bg-[#E2E8F0]"
            }`}
          />
        </div>

        {steps.map((step) => (
          <li
            key={step.number}
            className="relative flex min-w-0 flex-col items-center text-center"
          >
            <div
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${getCircleClass(step.state)}`}
            >
              {step.state === "completed" ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : step.state === "warning" ? (
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              ) : (
                step.number
              )}
            </div>
            <p
              className={`mt-2 text-xs font-bold leading-snug sm:text-sm ${
                step.state === "warning"
                  ? "text-[#B45309]"
                  : step.state === "upcoming"
                    ? "text-[#64748B]"
                    : "text-[#0F294A]"
              }`}
            >
              {step.number}. {step.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
              {step.detail}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
