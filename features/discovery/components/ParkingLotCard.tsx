"use client";

import { Camera, Clock, MapPin, Sparkles, TrainFront } from "lucide-react";
import {
  formatBaht,
  formatDistance,
  getMinPackagePrice,
  getStatusPresentation,
} from "../formatters";
import type { ParkingLotSummary } from "../types";

interface ParkingLotCardProps {
  lot: ParkingLotSummary;
  isSelected: boolean;
  onSelect: (lotId: string) => void;
  cardRef?: (element: HTMLButtonElement | null) => void;
}

export function ParkingLotCard({
  lot,
  isSelected,
  onSelect,
  cardRef,
}: ParkingLotCardProps) {
  const statusUI = getStatusPresentation(
    lot.availabilityStatus,
    lot.availableSlots,
    lot.totalSlots,
  );
  const distanceLabel = formatDistance(lot.distanceMeters, lot.distanceKm);
  const minPrice = getMinPackagePrice(lot);
  const isFull = lot.availabilityStatus === "FULL" || !lot.bookingOpen;

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onSelect(lot.id)}
      aria-pressed={isSelected}
      className={`group relative w-full rounded-xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 ${
        isSelected
          ? "border-[#1D4ED8] bg-[#EFF6FF]/65 ring-2 ring-[#1D4ED8]/15"
          : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/60"
      } ${isFull && !isSelected ? "opacity-90" : ""}`}
    >
      {/* Top Row: Name + Live Availability Badge */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[15px] font-semibold leading-snug text-[#0F294A] group-hover:text-[#1D4ED8]">
          {lot.name}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${statusUI.badgeBgClass} ${statusUI.badgeTextClass} ${statusUI.badgeBorderClass}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${statusUI.dotColorClass}`}
            aria-hidden="true"
          />
          <span>{statusUI.badgeText}</span>
        </span>
      </div>

      {/* Address Hint + Distance */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
        <span className="inline-flex items-center gap-1">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
            aria-hidden="true"
          />
          <span>{lot.addressHint}</span>
        </span>
        {distanceLabel ? (
          <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#334155]">
            {distanceLabel}
          </span>
        ) : null}
      </div>

      {/* LPR + Capability Tags */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
            lot.lprEnabled
              ? "bg-[#0F294A]/[0.06] text-[#0F294A]"
              : "bg-[#F1F5F9] text-[#64748B]"
          }`}
        >
          <Camera className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{lot.lprTagLabel}</span>
        </span>

        {lot.is24h ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>เปิด 24 ชม.</span>
          </span>
        ) : null}

        {lot.nearTransit ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#334155]">
            <TrainFront className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>ใกล้ BTS/MRT</span>
          </span>
        ) : null}
      </div>

      {/* Bottom Row: Hourly Rate + Free Booking Promo */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
        <div className="flex items-baseline gap-1">
          <span className="text-base font-bold tabular-nums text-[#0F294A]">
            {formatBaht(lot.hourlyRate)}
          </span>
          <span className="text-xs text-[#64748B]">/ชม.</span>
        </div>

        {lot.freeBookingFee ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#059669]">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              ฟรีค่าจอง (เหมา {lot.minBookHours} ชม. {minPrice} บ.)
            </span>
          </span>
        ) : (
          <span className="text-xs font-medium tabular-nums text-[#475569]">
            เหมา {lot.minBookHours} ชม. {formatBaht(minPrice)}
          </span>
        )}
      </div>
    </button>
  );
}
