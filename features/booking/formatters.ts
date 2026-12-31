/**
 * Shared formatting helpers for Booking Checkout, PromptPay Countdown, and Active LPR Pass.
 */

export function generateIdempotencyKey(prefix = "jh"): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

export function formatBahtDetailed(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} บาท`;
}

export function formatBahtCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `฿${safe.toLocaleString("th-TH")}`;
}

export function formatCountdownMmSs(remainingSeconds: number): string {
  const clamped = Math.max(0, Math.floor(remainingSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatThaiTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatThaiTimeWithSeconds(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })} น.`;
}

export function formatThaiDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatBookingTimeWindow(
  startIso: string,
  endIso: string,
): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "—";
  }

  const now = new Date();
  const isToday =
    start.getFullYear() === now.getFullYear() &&
    start.getMonth() === now.getMonth() &&
    start.getDate() === now.getDate();

  const datePrefix = isToday ? "วันนี้" : formatThaiDateShort(startIso);
  return `${datePrefix} ${formatThaiTime(startIso)} – ${formatThaiTime(endIso)} น.`;
}

export function formatPackageLabel(packageType: string): string {
  switch (packageType) {
    case "HOURS_2":
      return "เหมาจ่าย 2 ชม.";
    case "HOURS_3":
      return "เหมาจ่าย 3 ชม.";
    case "DAY_PASS":
      return "เหมาวัน";
    default:
      return packageType;
  }
}

export function maskThaiPhone(phone: string | null | undefined): string {
  if (!phone) return "08x-xxx-xxxx";
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("66") ? `0${digits.slice(2)}` : digits;
  if (local.length >= 10) {
    return `${local.slice(0, 3)}-xxx-${local.slice(-4)}`;
  }
  return phone;
}

export function formatBookingDurationHours(
  startIso: string,
  endIso: string,
): number {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return 0;
  }
  return Math.max(1, Math.round((endMs - startMs) / (60 * 60 * 1000)));
}

export interface ArrivalOption {
  id: "now" | "plus30" | "plus60";
  label: string;
  helper: string;
  offsetMinutes: number;
}

export const ARRIVAL_OPTIONS: ReadonlyArray<ArrivalOption> = [
  {
    id: "now",
    label: "เข้าจอดตอนนี้",
    helper: "เริ่มสิทธิ์ทันทีหลังจ่าย",
    offsetMinutes: 0,
  },
  {
    id: "plus30",
    label: "อีก 30 นาที",
    helper: "สลับรถได้ก่อนเข้า 15 นาที",
    offsetMinutes: 30,
  },
  {
    id: "plus60",
    label: "อีก 1 ชม.",
    helper: "จองล่วงหน้าก่อนออกเดินทาง",
    offsetMinutes: 60,
  },
];

export function resolveArrivalIso(optionId: ArrivalOption["id"]): string {
  const option =
    ARRIVAL_OPTIONS.find((item) => item.id === optionId) ?? ARRIVAL_OPTIONS[0];
  return new Date(Date.now() + option.offsetMinutes * 60 * 1000).toISOString();
}
