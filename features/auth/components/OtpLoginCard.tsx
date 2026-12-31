"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { ApiClientError, authApi } from "@/lib/api-client";
import type { CreateOtpRequestResponse } from "@/lib/types";
import { useSession } from "../hooks/useSession";
import {
  OtpCodeSchema,
  ThaiPhoneSchema,
  formatThaiPhoneDisplay,
  normalizePhoneInputForSubmit,
} from "../schemas";
import { OtpPhoneStep } from "./OtpPhoneStep";
import { OtpVerifyStep } from "./OtpVerifyStep";

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext) return "/";
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) return "/";
  return rawNext;
}

export function OtpLoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNextPath = getSafeNextPath(searchParams.get("next"));
  const { user, isLoading: isSessionLoading, setSessionUser } = useSession();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [challenge, setChallenge] = useState<CreateOtpRequestResponse | null>(
    null,
  );
  const [otpCode, setOtpCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [challengeLocked, setChallengeLocked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleRequestOtp = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const parsed = ThaiPhoneSchema.safeParse(
      normalizePhoneInputForSubmit(phoneInput),
    );
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "กรุณากรอกเบอร์โทรศัพท์มือถือไทย 10 หลักให้ถูกต้อง",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.requestOtp({ phoneNumber: parsed.data });
      setChallenge(response);
      setOtpCode("");
      setChallengeLocked(false);
      setResendCooldown(response.resendAvailableInSeconds ?? 45);
      setStep("otp");
      setInfoMessage(
        `ส่งรหัส OTP 6 หลักไปยัง ${formatThaiPhoneDisplay(response.phoneNumber)} แล้ว`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถส่งรหัส OTP ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challenge || resendCooldown > 0 || isResending) return;
    setErrorMessage(null);
    setInfoMessage(null);
    setIsResending(true);

    try {
      const response = await authApi.requestOtp({
        phoneNumber: challenge.phoneNumber,
      });
      setChallenge(response);
      setOtpCode("");
      setChallengeLocked(false);
      setResendCooldown(response.resendAvailableInSeconds ?? 45);
      setInfoMessage(
        `ส่งรหัส OTP ใหม่แล้ว (รหัสอ้างอิง Ref: ${response.refCode})`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถขอรหัส OTP ใหม่ได้ กรุณาลองอีกครั้ง",
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleVerifySubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!challenge || isSubmitting || challengeLocked) return;
    setErrorMessage(null);

    const parsed = OtpCodeSchema.safeParse(otpCode);
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "กรุณากรอกรหัส OTP ตัวเลข 6 หลักให้ครบถ้วน",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const sessionResult = await authApi.verifyOtp({
        challengeId: challenge.challengeId,
        otpCode: parsed.data,
      });
      setSessionUser(sessionResult.user);
      router.replace(safeNextPath);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (
          error.code === "OTP_MAX_ATTEMPTS" ||
          error.code === "OTP_EXPIRED"
        ) {
          setChallengeLocked(true);
          setResendCooldown(0);
        }
        setErrorMessage(error.message);
      } else {
        setErrorMessage("ไม่สามารถยืนยันรหัส OTP ได้ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToPhone = () => {
    setStep("phone");
    setOtpCode("");
    setChallengeLocked(false);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
      {!isSessionLoading && user ? (
        <div className="mb-6 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#059669]"
              aria-hidden="true"
            />
            <div className="space-y-2 text-sm">
              <p className="font-semibold text-[#065F46]">
                คุณเข้าสู่ระบบอยู่แล้ว
              </p>
              <p className="text-xs text-[#047857]">
                กำลังใช้งานบัญชี{" "}
                <span className="font-semibold">
                  {user.fullName?.trim() ||
                    formatThaiPhoneDisplay(user.phoneNumber)}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={safeNextPath}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
                >
                  ไปยังหน้าค้นหาที่จอด
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/account"
                  className="inline-flex items-center rounded-lg border border-[#6EE7B7] bg-white px-3 py-1.5 text-xs font-semibold text-[#065F46] hover:bg-[#F0FDF4]"
                >
                  ดูบัญชีของฉัน
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mb-6 space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {step === "phone"
              ? "เข้าสู่ระบบ / สมัครสมาชิกอัตโนมัติ"
              : "ยืนยันรหัส SMS OTP 6 หลัก"}
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#0F294A]">
          {step === "phone"
            ? "เข้าสู่ระบบด้วยเบอร์มือถือ"
            : "กรอกรหัสยืนยัน OTP"}
        </h1>

        <p className="text-sm leading-relaxed text-[#475569]">
          {step === "phone"
            ? "กรอกเบอร์มือถือไทย 10 หลักเพื่อรับรหัส SMS OTP สำหรับจองที่จอดล่วงหน้าและบันทึกป้ายทะเบียนรถ"
            : "กรอกรหัสตัวเลข 6 หลักที่ส่งไปยังเบอร์มือถือของคุณเพื่อเข้าใช้งานทันที"}
        </p>
      </div>

      {infoMessage ? (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-3 text-xs font-medium text-[#1E40AF]"
        >
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]"
            aria-hidden="true"
          />
          <span>{infoMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {step === "phone" || !challenge ? (
        <OtpPhoneStep
          phoneInput={phoneInput}
          onPhoneChange={(val) => {
            setPhoneInput(val);
            if (errorMessage) setErrorMessage(null);
          }}
          isSubmitting={isSubmitting}
          onSubmit={handleRequestOtp}
        />
      ) : (
        <OtpVerifyStep
          challenge={challenge}
          otpCode={otpCode}
          onOtpChange={(val) => {
            setOtpCode(val);
            if (errorMessage) setErrorMessage(null);
          }}
          resendCooldown={resendCooldown}
          isSubmitting={isSubmitting}
          isResending={isResending}
          challengeLocked={challengeLocked}
          hasError={Boolean(errorMessage)}
          onBackToPhone={handleBackToPhone}
          onResendOtp={handleResendOtp}
          onSubmit={handleVerifySubmit}
        />
      )}

      <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF] hover:text-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <span>ข้ามไปดูแผนที่ลานจอดว่างก่อน →</span>
        </Link>
      </div>
    </div>
  );
}
