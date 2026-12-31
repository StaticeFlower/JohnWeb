"use client";

import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Loader2, RefreshCw } from "lucide-react";
import type { CreateOtpRequestResponse } from "@/lib/types";
import { formatThaiPhoneDisplay } from "../schemas";
import { OtpDigitInputs } from "./OtpDigitInputs";

interface OtpVerifyStepProps {
  challenge: CreateOtpRequestResponse;
  otpCode: string;
  onOtpChange: (value: string) => void;
  resendCooldown: number;
  isSubmitting: boolean;
  isResending: boolean;
  challengeLocked: boolean;
  hasError: boolean;
  onBackToPhone: () => void;
  onResendOtp: () => void;
  onSubmit: (event: FormEvent) => void;
}

export function OtpVerifyStep({
  challenge,
  otpCode,
  onOtpChange,
  resendCooldown,
  isSubmitting,
  isResending,
  challengeLocked,
  hasError,
  onBackToPhone,
  onResendOtp,
  onSubmit,
}: OtpVerifyStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-[#64748B]">เบอร์โทรศัพท์ที่รับรหัส</p>
            <p className="text-sm font-bold tabular-nums text-[#0F294A]">
              {formatThaiPhoneDisplay(challenge.phoneNumber)}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToPhone}
            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>เปลี่ยนเบอร์</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 font-semibold text-[#0F294A] ring-1 ring-[#E2E8F0]">
            <span className="font-normal text-[#64748B]">รหัสอ้างอิง:</span>
            <span className="font-mono tracking-wider text-[#1D4ED8]">
              Ref {challenge.refCode}
            </span>
          </span>
          <span className="text-[#64748B]">
            มีอายุ {Math.round((challenge.expiresInSeconds ?? 300) / 60)} นาที
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-sm font-semibold text-[#0F294A]">
          รหัสยืนยัน OTP 6 หลัก
        </p>
        <OtpDigitInputs
          value={otpCode}
          onChange={onOtpChange}
          disabled={isSubmitting || challengeLocked}
          hasError={hasError}
          autoFocusKey={challenge.challengeId}
        />
        <p className="text-xs text-[#64748B]">
          สามารถวาง (Paste) รหัสตัวเลข 6 หลักจาก SMS ได้ทันที
        </p>
      </div>

      {challengeLocked ? (
        <button
          type="button"
          onClick={onResendOtp}
          disabled={isResending}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F294A] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#163760] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${isResending ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>
            {isResending ? "กำลังส่งรหัสใหม่..." : "ขอรหัส OTP ใหม่"}
          </span>
        </button>
      ) : (
        <button
          type="submit"
          disabled={isSubmitting || otpCode.trim().length !== 6}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#93C5FD]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>กำลังตรวจสอบรหัส OTP...</span>
            </>
          ) : (
            <>
              <span>ยืนยันและเข้าสู่ระบบ</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      )}

      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-[#64748B]">ยังไม่ได้รับรหัส SMS?</span>
        {resendCooldown > 0 ? (
          <span className="font-semibold tabular-nums text-[#475569]">
            ขอรหัสใหม่ได้ใน {resendCooldown} วินาที
          </span>
        ) : (
          <button
            type="button"
            onClick={onResendOtp}
            disabled={isResending}
            className="inline-flex items-center gap-1.5 rounded font-semibold text-[#1D4ED8] hover:text-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isResending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>
              {isResending ? "กำลังส่งรหัสใหม่..." : "ส่งรหัส OTP อีกครั้ง"}
            </span>
          </button>
        )}
      </div>
    </form>
  );
}
