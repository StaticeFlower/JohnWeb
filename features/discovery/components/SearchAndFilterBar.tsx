"use client";

import { useId } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Camera,
  CheckCircle2,
  Clock,
  LogIn,
  MapPin,
  Search,
  Sparkles,
  TrainFront,
  X,
} from "lucide-react";
import { useSession } from "@/features/auth/hooks/useSession";
import { formatThaiPhoneDisplay } from "@/features/auth/schemas";
import { useVehicles } from "@/features/vehicles/hooks/useVehicles";
import { TIME_SLOT_PRESETS } from "../formatters";
import type { DiscoveryFilterState, ParkingLotSortBy } from "../types";

type BooleanFilterKey =
  | "availableOnly"
  | "lprOnly"
  | "freeBookingOnly"
  | "nearTransit"
  | "is24h";

interface FilterChipConfig {
  key: BooleanFilterKey;
  label: string;
  shortLabel: string;
  icon: typeof CheckCircle2;
}

const FILTER_CHIPS: ReadonlyArray<FilterChipConfig> = [
  {
    key: "availableOnly",
    label: "ว่างพร้อมจอด",
    shortLabel: "ว่างพร้อมจอด",
    icon: CheckCircle2,
  },
  {
    key: "lprOnly",
    label: "เชื่อมกล้อง LPR เดิม",
    shortLabel: "กล้อง LPR เดิม",
    icon: Camera,
  },
  {
    key: "freeBookingOnly",
    label: "ฟรีค่าจอง (เหมา 2 ชม.)",
    shortLabel: "ฟรีค่าจอง",
    icon: Sparkles,
  },
  {
    key: "nearTransit",
    label: "ใกล้ BTS / MRT",
    shortLabel: "ใกล้ BTS/MRT",
    icon: TrainFront,
  },
  {
    key: "is24h",
    label: "เปิด 24 ชม.",
    shortLabel: "24 ชม.",
    icon: Clock,
  },
];

const SORT_OPTIONS: ReadonlyArray<{ value: ParkingLotSortBy; label: string }> = [
  { value: "distance", label: "ใกล้ฉันที่สุด" },
  { value: "priceAsc", label: "ราคาต่ำสุด" },
  { value: "slotsDesc", label: "ที่ว่างมากสุด" },
];

interface SearchAndFilterBarProps {
  searchInput: string;
  filters: DiscoveryFilterState;
  hasActiveBooleanFilters: boolean;
  totalResults: number;
  onSearchInputChange: (value: string) => void;
  onSubmitSearch: (overrideQuery?: string) => void;
  onToggleFilter: (key: BooleanFilterKey) => void;
  onResetBooleanFilters: () => void;
  onSortChange: (sortBy: ParkingLotSortBy) => void;
  onTimeSlotChange: (timeSlotId: string) => void;
}

export function SearchAndFilterBar({
  searchInput,
  filters,
  hasActiveBooleanFilters,
  onSearchInputChange,
  onSubmitSearch,
  onToggleFilter,
  onResetBooleanFilters,
  onSortChange,
  onTimeSlotChange,
}: SearchAndFilterBarProps) {
  const desktopSearchId = useId();
  const desktopTimeId = useId();
  const desktopSortId = useId();
  const mobileSearchId = useId();
  const mobileSortId = useId();
  const { user } = useSession();
  const { defaultVehicle } = useVehicles();

  const mobileSignedInLabel = user
    ? defaultVehicle?.plateNumber || formatThaiPhoneDisplay(user.phoneNumber)
    : null;

  const activeTimePreset =
    TIME_SLOT_PRESETS.find((preset) => preset.id === filters.timeSlotId) ??
    TIME_SLOT_PRESETS[0];

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmitSearch();
  };

  return (
    <section
      aria-label="ค้นหาและตัวกรองลานจอดรถ"
      className="w-full min-w-0 max-w-full shrink-0 overflow-x-hidden border-b border-[#E2E8F0] bg-white"
    >
      {/* Desktop Search & Filter Bar (>= lg) */}
      <div className="mx-auto hidden max-w-[1440px] flex-col gap-3 px-6 py-3.5 lg:flex">
        <form
          role="search"
          onSubmit={handleFormSubmit}
          className="flex items-center gap-3"
        >
          <div className="relative flex-1">
            <label htmlFor={desktopSearchId} className="sr-only">
              ค้นหาย่าน อาคาร หรือสถานีรถไฟฟ้า
            </label>
            <MapPin
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <input
              id={desktopSearchId}
              type="search"
              value={searchInput}
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="สีลม – สาทร, BTS ศาลาแดง, รพ.เซนต์หลุยส์ หรือชื่ออาคาร..."
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pl-10 pr-9 text-sm text-[#0F172A] placeholder:text-[#64748B] transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => onSubmitSearch("")}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="relative w-[250px] shrink-0">
            <label htmlFor={desktopTimeId} className="sr-only">
              เลือกช่วงเวลาที่ต้องการจอด
            </label>
            <Clock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]"
              aria-hidden="true"
            />
            <select
              id={desktopTimeId}
              value={filters.timeSlotId}
              onChange={(event) => onTimeSlotChange(event.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] pl-10 pr-8 text-sm font-medium text-[#0F294A] transition-colors hover:border-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {TIME_SLOT_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>ค้นหา</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="ตัวกรองคุณสมบัติลานจอดรถ"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              aria-pressed={!hasActiveBooleanFilters}
              onClick={onResetBooleanFilters}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 ${
                !hasActiveBooleanFilters
                  ? "border-[#0F294A] bg-[#0F294A] text-white"
                  : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#0F294A]"
              }`}
            >
              <span>ทั้งหมด</span>
            </button>

            {FILTER_CHIPS.map((chip) => {
              const Icon = chip.icon;
              const active = filters[chip.key];
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleFilter(chip.key)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 ${
                    active
                      ? "border-[#1D4ED8] bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:border-[#CBD5E1] hover:bg-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label
              htmlFor={desktopSortId}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เรียงตาม</span>
            </label>
            <select
              id={desktopSortId}
              value={filters.sortBy}
              onChange={(event) =>
                onSortChange(event.target.value as ParkingLotSortBy)
              }
              className="h-8 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#0F294A] transition-colors hover:border-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Compact Search Pill + Horizontal Chips (< lg) */}
      <div className="flex w-full min-w-0 max-w-full flex-col gap-2 overflow-hidden px-3 py-2.5 lg:hidden">
        <div className="flex w-full min-w-0 items-center gap-2">
          <form
            role="search"
            onSubmit={handleFormSubmit}
            className="relative flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 shadow-2xs focus-within:border-[#1D4ED8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1D4ED8]/20"
          >
            <Search
              className="h-4 w-4 shrink-0 text-[#1D4ED8]"
              aria-hidden="true"
            />
            <label htmlFor={mobileSearchId} className="sr-only">
              ค้นหาลานจอดรถ
            </label>
            <input
              id={mobileSearchId}
              type="search"
              value={searchInput}
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="สีลม – สาทร • ค้นหาลานว่าง..."
              className="w-full min-w-0 bg-transparent text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => onSubmitSearch("")}
                aria-label="ล้างคำค้นหา"
                className="shrink-0 rounded-full p-1 text-[#64748B] hover:bg-[#E2E8F0]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <span className="hidden shrink-0 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] sm:inline-flex">
                {activeTimePreset.shortLabel}
              </span>
            )}
          </form>

          {!user ? (
            <Link
              href="/login"
              aria-label="เข้าสู่ระบบ"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#0F294A] px-3 text-xs font-semibold text-white md:hidden"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>เข้าสู่ระบบ</span>
            </Link>
          ) : (
            <Link
              href={defaultVehicle ? "/vehicles" : "/account"}
              aria-label={
                defaultVehicle
                  ? `รถคันหลัก ${defaultVehicle.plateNumber}`
                  : `บัญชีของฉัน ${mobileSignedInLabel}`
              }
              className="inline-flex h-9 max-w-[126px] shrink-0 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0F294A] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] md:hidden"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[#1D4ED8]"
                aria-hidden="true"
              />
              <span className="truncate tabular-nums">
                {mobileSignedInLabel}
              </span>
            </Link>
          )}
        </div>

        <div className="relative flex w-full min-w-0 max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            aria-pressed={!hasActiveBooleanFilters}
            onClick={onResetBooleanFilters}
            className={`inline-flex h-7 shrink-0 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
              !hasActiveBooleanFilters
                ? "border-[#0F294A] bg-[#0F294A] text-white"
                : "border-[#CBD5E1] bg-white text-[#475569]"
            }`}
          >
            ทั้งหมด
          </button>

          {FILTER_CHIPS.map((chip) => {
            const Icon = chip.icon;
            const active = filters[chip.key];
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleFilter(chip.key)}
                className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#1D4ED8] bg-[#EFF6FF] font-semibold text-[#1D4ED8]"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]"
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{chip.shortLabel}</span>
              </button>
            );
          })}

          <div className="relative shrink-0 pl-1">
            <label htmlFor={mobileSortId} className="sr-only">
              เรียงลำดับลานจอด
            </label>
            <select
              id={mobileSortId}
              value={filters.sortBy}
              onChange={(event) =>
                onSortChange(event.target.value as ParkingLotSortBy)
              }
              className="h-7 rounded-full border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#0F294A]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
