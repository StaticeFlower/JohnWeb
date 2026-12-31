"use client";

import type { FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

interface OtpPhoneStepProps {
  phoneInput: string;
  onPhoneChange: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: (event: FormEvent) => void;
}

export function OtpPhoneStep({
  phoneInput,
  onPhoneChange,
  isSubmitting,
  onSubmit,
}: OtpPhoneStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <label
          htmlFor="thai-phone-input"
          className="block text-sm font-semibold text-[#0F294A]"
        >
          เบอร์โทรศัพท์มือถือไทย
        </label>
        <div className="flex overflow-hidden rounded-xl border border-[#CBD5E1] bg-white transition-colors focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/20">
          <div
            aria-hidden="true"
            className="flex shrink-0 items-center gap-1.5 border-r border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F294A]"
          >
            <span className="inline-flex h-5 items-center rounded bg-[#EFF6FF] px-1.5 text-[11px] font-bold text-[#1D4ED8]">
              TH
            </span>
            <span>+66</span>
          </div>
          <input
            id="thai-phone-input"
            name="phoneNumber"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="081-234-5678"
            value={phoneInput}
            onChange={(e) => onPhoneChange(e.target.value)}
            disabled={isSubmitting}
            className="h-12 w-full bg-white px-3.5 text-base font-medium text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none disabled:opacity-60"
            required
          />
        </div>
        <p className="text-xs text-[#64748B]">
          รองรับเบอร์มือถือไทย 10 หลัก (ขึ้นต้นด้วย 06, 08 หรือ 09)
          ระบบจะส่ง SMS OTP ภายในไม่กี่วินาที
        </p>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || phoneInput.trim().length === 0}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#93C5FD]"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>กำลังส่งรหัส OTP...</span>
          </>
        ) : (
          <>
            <span>ขอรหัส OTP</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
