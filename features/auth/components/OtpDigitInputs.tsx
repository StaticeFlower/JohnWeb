"use client";

import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

interface OtpDigitInputsProps {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  hasError?: boolean;
  autoFocusKey?: string;
  onComplete?: (code: string) => void;
}

const OTP_LENGTH = 6;

export function OtpDigitInputs({
  value,
  onChange,
  disabled = false,
  hasError = false,
  autoFocusKey,
  onComplete,
}: OtpDigitInputsProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, idx) => value[idx] ?? "");

  useEffect(() => {
    if (!disabled && autoFocusKey) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocusKey, disabled]);

  const focusIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const applyDigits = (nextDigits: string[], nextFocusIndex?: number) => {
    const joined = nextDigits.join("").slice(0, OTP_LENGTH);
    onChange(joined);
    if (nextFocusIndex !== undefined) {
      focusIndex(nextFocusIndex);
    }
    if (joined.length === OTP_LENGTH && /^\d{6}$/.test(joined)) {
      onComplete?.(joined);
    }
  };

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      applyDigits(next);
      return;
    }

    const next = [...digits];
    if (cleaned.length > 1) {
      for (let i = 0; i < cleaned.length && index + i < OTP_LENGTH; i += 1) {
        next[index + i] = cleaned[i] ?? "";
      }
      const targetIndex = Math.min(OTP_LENGTH - 1, index + cleaned.length);
      applyDigits(next, targetIndex);
      return;
    }

    next[index] = cleaned;
    const targetIndex = index < OTP_LENGTH - 1 ? index + 1 : index;
    applyDigits(next, targetIndex);
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        applyDigits(next, index);
      } else if (index > 0) {
        next[index - 1] = "";
        applyDigits(next, index - 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusIndex(index + 1);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array.from(
      { length: OTP_LENGTH },
      (_, idx) => pasted[idx] ?? "",
    );
    const focusTarget = Math.min(OTP_LENGTH - 1, pasted.length - 1);
    applyDigits(next, focusTarget);
  };

  return (
    <div
      role="group"
      aria-label="กรอกรหัส OTP 6 หลัก"
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {digits.map((digit, index) => {
        const isFilled = digit.length > 0;
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={OTP_LENGTH}
            value={digit}
            disabled={disabled}
            aria-label={`รหัส OTP หลักที่ ${index + 1}`}
            aria-invalid={hasError ? "true" : undefined}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.currentTarget.select()}
            className={`h-13 sm:h-14 w-full rounded-xl border text-center text-xl font-bold tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 ${
              disabled ? "cursor-not-allowed opacity-60" : ""
            } ${
              hasError
                ? "border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] focus:border-[#DC2626]"
                : isFilled
                  ? "border-[#1D4ED8] bg-[#EFF6FF]/60 text-[#0F294A] focus:border-[#1D4ED8]"
                  : "border-[#CBD5E1] bg-white text-[#0F172A] focus:border-[#1D4ED8]"
            }`}
          />
        );
      })}
    </div>
  );
}
