import type {
  AvailabilityStatus,
  NormalizedParkingPackage,
  ParkingLotDetail,
  ParkingLotSummary,
} from "./types";

export interface TimeSlotPreset {
  id: string;
  label: string;
  shortLabel: string;
  hours: number;
}

export const TIME_SLOT_PRESETS: ReadonlyArray<TimeSlotPreset> = [
  {
    id: "today-13-15",
    label: "วันนี้ 13:00–15:00 (2 ชม.)",
    shortLabel: "13:00–15:00 (2 ชม.)",
    hours: 2,
  },
  {
    id: "today-15-18",
    label: "วันนี้ 15:00–18:00 (3 ชม.)",
    shortLabel: "15:00–18:00 (3 ชม.)",
    hours: 3,
  },
  {
    id: "today-09-18",
    label: "วันนี้ 09:00–18:00 (เหมาวัน)",
    shortLabel: "09:00–18:00 (เหมาวัน)",
    hours: 9,
  },
  {
    id: "now-2h",
    label: "เข้าจอดตอนนี้ (2 ชม.)",
    shortLabel: "ตอนนี้ (2 ชม.)",
    hours: 2,
  },
];

export function formatBaht(amount: number, includeDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (includeDecimals) {
    return `${safe.toLocaleString("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} บาท`;
  }
  return `฿${safe.toLocaleString("th-TH")}`;
}

export function formatDistance(
  distanceMeters?: number | null,
  distanceKm?: number | null,
): string {
  const meters =
    typeof distanceMeters === "number" && Number.isFinite(distanceMeters)
      ? Math.round(distanceMeters)
      : typeof distanceKm === "number" && Number.isFinite(distanceKm)
        ? Math.round(distanceKm * 1000)
        : null;

  if (meters === null) return "";
  if (meters < 1000) {
    return `${meters} ม.`;
  }
  return `${(meters / 1000).toFixed(1)} กม.`;
}

export function getMinPackagePrice(lot: ParkingLotSummary): number {
  if (typeof lot.minBookPrice === "number" && lot.minBookPrice > 0) {
    return lot.minBookPrice;
  }
  return lot.hourlyRate * (lot.minBookHours || 2);
}

export function computeEffectiveStatus(
  availableSlots: number,
  limitedThreshold: number,
  bookingOpen: boolean,
): AvailabilityStatus {
  if (!bookingOpen || availableSlots <= 0) {
    return "FULL";
  }
  if (availableSlots <= limitedThreshold) {
    return "LIMITED";
  }
  return "AVAILABLE";
}

export interface StatusPresentation {
  badgeText: string;
  pinShortText: string;
  statusNameTh: string;
  dotColorClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  pinBgClass: string;
  pinTextClass: string;
  pinBorderClass: string;
}

export function getStatusPresentation(
  status: AvailabilityStatus,
  availableSlots: number,
  totalSlots: number,
): StatusPresentation {
  if (status === "FULL") {
    return {
      badgeText: "เต็ม",
      pinShortText: "เต็ม",
      statusNameTh: "เต็ม",
      dotColorClass: "bg-[#DC2626]",
      badgeBgClass: "bg-[#FEF2F2]",
      badgeTextClass: "text-[#DC2626]",
      badgeBorderClass: "border-[#FECACA]",
      pinBgClass: "bg-[#F1F5F9]",
      pinTextClass: "text-[#475569]",
      pinBorderClass: "border-[#CBD5E1]",
    };
  }

  if (status === "LIMITED") {
    return {
      badgeText: `เหลือ ${availableSlots}/${totalSlots} ช่อง`,
      pinShortText: `เหลือ ${availableSlots}`,
      statusNameTh: "ใกล้เต็ม",
      dotColorClass: "bg-[#D97706]",
      badgeBgClass: "bg-[#FFFBEB]",
      badgeTextClass: "text-[#B45309]",
      badgeBorderClass: "border-[#FDE68A]",
      pinBgClass: "bg-white",
      pinTextClass: "text-[#0F294A]",
      pinBorderClass: "border-[#F59E0B]",
    };
  }

  return {
    badgeText: `ว่าง ${availableSlots}/${totalSlots} ช่อง`,
    pinShortText: `ว่าง ${availableSlots}`,
    statusNameTh: "ว่างพร้อมจอด",
    dotColorClass: "bg-[#10B981]",
    badgeBgClass: "bg-[#ECFDF5]",
    badgeTextClass: "text-[#059669]",
    badgeBorderClass: "border-[#A7F3D0]",
    pinBgClass: "bg-white",
    pinTextClass: "text-[#0F294A]",
    pinBorderClass: "border-[#10B981]",
  };
}

interface RawBackendPackage {
  packageType?: string;
  code?: string;
  id?: string;
  label?: string;
  durationHours?: number;
  hours?: number;
  baseAmount?: number;
  totalPrice?: number;
  priceBaht?: number;
  bookingFee?: number;
  bookingFeeBaht?: number;
  totalAmount?: number;
  freeBookingFee?: boolean;
}

/**
 * Normalizes duration packages returned by GET /api/v1/parking-lots/:lotId
 * into a single predictable UI model, with graceful fallback from summary rates.
 */
export function normalizeLotPackages(
  lot: ParkingLotSummary | ParkingLotDetail,
): NormalizedParkingPackage[] {
  const detail = lot as ParkingLotDetail;
  const rawList: RawBackendPackage[] =
    (detail.packages as RawBackendPackage[] | undefined) ??
    (detail.durationPackages as RawBackendPackage[] | undefined) ??
    [];

  if (rawList.length > 0) {
    return rawList.map((item, idx) => {
      const packageType =
        item.packageType ?? item.code ?? item.id ?? `PKG_${idx}`;
      const durationHours = item.durationHours ?? item.hours ?? 2;
      const bookingFee =
        item.bookingFee ?? item.bookingFeeBaht ?? (lot.freeBookingFee ? 0 : 20);
      const baseAmount =
        item.baseAmount ??
        item.priceBaht ??
        (typeof item.totalAmount === "number"
          ? Math.max(0, item.totalAmount - bookingFee)
          : typeof item.totalPrice === "number"
            ? Math.max(0, item.totalPrice - bookingFee)
            : lot.hourlyRate * durationHours);
      const totalAmount =
        item.totalAmount ?? item.totalPrice ?? baseAmount + bookingFee;
      const freeBookingFee =
        typeof item.freeBookingFee === "boolean"
          ? item.freeBookingFee
          : bookingFee === 0;

      return {
        id: packageType,
        packageType,
        label: item.label ?? `${durationHours} ชม.`,
        durationHours,
        baseAmount,
        bookingFee,
        totalAmount,
        freeBookingFee,
      };
    });
  }

  return buildFallbackPackages(lot);
}

export function buildFallbackPackages(
  lot: ParkingLotSummary,
): NormalizedParkingPackage[] {
  const bookingFee = lot.freeBookingFee ? 0 : 20;
  const packages: NormalizedParkingPackage[] = [];

  if ((lot.minBookHours || 2) <= 2) {
    const base2h = lot.hourlyRate * 2;
    packages.push({
      id: "HOURS_2",
      packageType: "HOURS_2",
      label: "2 ชม.",
      durationHours: 2,
      baseAmount: base2h,
      bookingFee,
      totalAmount: base2h + bookingFee,
      freeBookingFee: lot.freeBookingFee,
    });
  }

  const base3h = lot.hourlyRate * 3;
  packages.push({
    id: "HOURS_3",
    packageType: "HOURS_3",
    label: "3 ชม.",
    durationHours: 3,
    baseAmount: base3h,
    bookingFee,
    totalAmount: base3h + bookingFee,
    freeBookingFee: lot.freeBookingFee,
  });

  if (lot.dayPassRate !== null && lot.dayPassRate > 0) {
    packages.push({
      id: "DAY_PASS",
      packageType: "DAY_PASS",
      label: "เหมาวัน",
      durationHours: lot.is24h ? 24 : 12,
      baseAmount: lot.dayPassRate,
      bookingFee,
      totalAmount: lot.dayPassRate + bookingFee,
      freeBookingFee: lot.freeBookingFee,
    });
  }

  return packages;
}
