import type { BookingPackageType, BookingStatus } from "@/lib/types";

export function formatBaht(amount: number, withDecimals = true): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0,
  }).format(amount);
}

export function formatThaiDateTimeRange(
  startIso: string,
  endIso: string,
): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} – ${endIso}`;
  }

  const datePart = new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "2-digit",
  }).format(start);

  const timeFormatter = new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${datePart} • ${timeFormatter.format(start)}–${timeFormatter.format(end)} น.`;
}

export function formatThaiDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${new Intl.DateTimeFormat("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date)} น.`;
}

export function getPackageLabel(packageType: BookingPackageType): string {
  switch (packageType) {
    case "HOURS_2":
      return "เหมา 2 ชม.";
    case "HOURS_3":
      return "เหมา 3 ชม.";
    case "DAY_PASS":
      return "เหมาทั้งวัน";
    default:
      return packageType;
  }
}

export interface BookingStatusBadgeMeta {
  label: string;
  className: string;
  isActive: boolean;
}

export function getBookingStatusBadge(
  status: BookingStatus,
): BookingStatusBadgeMeta {
  switch (status) {
    case "HOLD":
      return {
        label: "รอชำระ PromptPay",
        className: "bg-[#FFFBEB] text-[#D97706] ring-1 ring-[#FDE68A]",
        isActive: true,
      };
    case "PAID":
      return {
        label: "กำลังใช้งาน • รอเข้าลาน",
        className: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
        isActive: true,
      };
    case "ACTIVE_IN_LOT":
      return {
        label: "กำลังจอดในลาน",
        className: "bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#BFDBFE]",
        isActive: true,
      };
    case "OVERSTAY":
      return {
        label: "เกินเวลาจอด",
        className: "bg-[#FEF2F2] text-[#DC2626] ring-1 ring-[#FECACA]",
        isActive: true,
      };
    case "COMPLETED":
      return {
        label: "เสร็จสิ้น",
        className: "bg-[#ECFDF5] text-[#059669] ring-1 ring-[#A7F3D0]",
        isActive: false,
      };
    case "EXPIRED":
      return {
        label: "หมดเวลาจอง",
        className: "bg-[#F1F5F9] text-[#64748B] ring-1 ring-[#E2E8F0]",
        isActive: false,
      };
    case "CANCELLED":
      return {
        label: "ยกเลิกแล้ว",
        className: "bg-[#F1F5F9] text-[#64748B] ring-1 ring-[#E2E8F0]",
        isActive: false,
      };
  }
}
