import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ThaiPhoneSchema = z
  .string()
  .transform((raw) => raw.replace(/[\s-]/g, ""))
  .refine((val) => /^(0[689]\d{8}|\+66[689]\d{8})$/.test(val), {
    message: "กรุณากรอกเบอร์โทรศัพท์มือถือไทย 10 หลักให้ถูกต้อง (ขึ้นต้นด้วย 06, 08 หรือ 09)",
  })
  .transform((val) => (val.startsWith("0") ? `+66${val.slice(1)}` : val));

export const OtpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "กรุณากรอกรหัส OTP ตัวเลข 6 หลักให้ครบถ้วน");

export const UpdateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .max(100, "ชื่อ-นามสกุลต้องไม่เกิน 100 ตัวอักษร")
    .transform((val) => (val.length === 0 ? null : val)),
  email: z
    .string()
    .trim()
    .max(120, "อีเมลต้องไม่เกิน 120 ตัวอักษร")
    .refine((val) => val.length === 0 || EMAIL_PATTERN.test(val), {
      message: "กรุณากรอกรูปแบบอีเมลให้ถูกต้อง",
    })
    .transform((val) => (val.length === 0 ? null : val)),
});

export type UpdateProfileFormValues = {
  fullName: string;
  email: string;
};

/**
 * Formats an E.164 Thai number (+66812345678) or local 10-digit number
 * into a clean display form: 081-234-5678.
 */
export function formatThaiPhoneDisplay(phoneNumber: string): string {
  const cleaned = phoneNumber.replace(/[\s-]/g, "");
  let local = cleaned;
  if (cleaned.startsWith("+66")) {
    local = `0${cleaned.slice(3)}`;
  } else if (cleaned.startsWith("66") && cleaned.length === 11) {
    local = `0${cleaned.slice(2)}`;
  }
  if (/^0\d{9}$/.test(local)) {
    return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
  }
  return phoneNumber;
}

/**
 * Formats the local portion after +66 prefix (e.g. "81-234-5678" or "081-234-5678")
 * while keeping typing smooth and predictable.
 */
export function normalizePhoneInputForSubmit(rawInput: string): string {
  const cleaned = rawInput.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+66")) return cleaned;
  if (cleaned.startsWith("0")) return cleaned;
  if (/^[689]\d{8}$/.test(cleaned)) return `0${cleaned}`;
  return cleaned;
}

export function formatThaiDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
