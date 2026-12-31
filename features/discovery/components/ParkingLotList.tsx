"use client";

import { useEffect, useRef } from "react";
import {
  AlertCircle,
  Camera,
  RefreshCw,
  SearchX,
  ShieldCheck,
} from "lucide-react";
import type { LiveConnectionState, ParkingLotSummary } from "../types";
import { ParkingLotCard } from "./ParkingLotCard";

interface ParkingLotListProps {
  lots: ParkingLotSummary[];
  selectedLotId: string | null;
  searchQuery: string;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  connectionState: LiveConnectionState;
  compactHeader?: boolean;
  onSelectLot: (lotId: string) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

function ParkingLotCardSkeleton() {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="h-4 w-3/5 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="h-5 w-20 animate-pulse rounded-full bg-[#E2E8F0]" />
      </div>
      <div className="mt-2.5 h-3.5 w-2/3 animate-pulse rounded bg-[#F1F5F9]" />
      <div className="mt-2.5 flex gap-2">
        <div className="h-5 w-36 animate-pulse rounded bg-[#F1F5F9]" />
        <div className="h-5 w-16 animate-pulse rounded bg-[#F1F5F9]" />
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5">
        <div className="h-5 w-16 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="h-5 w-36 animate-pulse rounded-full bg-[#ECFDF5]" />
      </div>
    </div>
  );
}

export function ParkingLotList({
  lots,
  selectedLotId,
  searchQuery,
  isLoading,
  isRefreshing,
  error,
  connectionState,
  compactHeader = false,
  onSelectLot,
  onResetFilters,
  onRetry,
}: ParkingLotListProps) {
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (!selectedLotId) return;
    const target = cardRefs.current.get(selectedLotId);
    if (target) {
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [selectedLotId]);

  const headingText = searchQuery.trim()
    ? `ผลการค้นหา “${searchQuery.trim()}”`
    : "ลานจอดที่เชื่อม LPR ย่านสีลม–สาทร";

  const liveBadgeText =
    connectionState === "sse" ? "อัปเดตสด 5 วิ" : "ซิงก์สดทุก 5 วิ";

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 max-w-full flex-col bg-[#F8FAFC]">
      {/* Column / Sheet Header */}
      <div
        className={`flex shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 ${
          compactHeader ? "py-2.5" : "py-3.5"
        }`}
      >
        <div className="min-w-0">
          {compactHeader ? (
            <h2 className="truncate text-sm font-bold text-[#0F294A]">
              {headingText}
            </h2>
          ) : (
            <h1 className="truncate text-[15px] font-bold text-[#0F294A]">
              {headingText}
            </h1>
          )}
          <p className="mt-0.5 text-xs text-[#64748B]">
            {isLoading
              ? "กำลังดึงยอดช่องว่างสด..."
              : `พบ ${lots.length} ลานจอด • กดเพื่อดูแพ็กเกจ`}
          </p>
        </div>

        <div
          aria-live="polite"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#059669]"
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
          </span>
          <span>{isRefreshing ? "กำลังอัปเดต..." : liveBadgeText}</span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
        {isLoading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="กำลังโหลดข้อมูลลานจอดรถ"
            className="space-y-2.5"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <ParkingLotCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-center"
          >
            <AlertCircle
              className="mx-auto h-8 w-8 text-[#DC2626]"
              aria-hidden="true"
            />
            <h3 className="mt-2 text-sm font-semibold text-[#0F294A]">
              โหลดรายการลานจอดไม่สำเร็จ
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลองโหลดใหม่</span>
            </button>
          </div>
        ) : lots.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center"
          >
            <SearchX
              className="mx-auto h-9 w-9 text-[#94A3B8]"
              aria-hidden="true"
            />
            <h3 className="mt-2.5 text-sm font-semibold text-[#0F294A]">
              ไม่พบลานจอดที่ตรงกับเงื่อนไข
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              ลองลดตัวกรองบางข้อ หรือค้นหาด้วยชื่อย่านอื่นในกรุงเทพฯ
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 inline-flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F294A] hover:bg-[#E2E8F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        ) : (
          <ul role="list" className="space-y-2.5">
            {lots.map((lot) => (
              <li key={lot.id}>
                <ParkingLotCard
                  lot={lot}
                  isSelected={lot.id === selectedLotId}
                  onSelect={onSelectLot}
                  cardRef={(el) => {
                    if (el) {
                      cardRefs.current.set(lot.id, el);
                    } else {
                      cardRefs.current.delete(lot.id);
                    }
                  }}
                />
              </li>
            ))}
          </ul>
        )}

        {/* Bottom LPR Plug-in Info Banner */}
        <div className="mt-3.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F294A] text-white">
              <Camera className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F294A]">
                เชื่อมต่อกล้อง LPR เดิมของลาน (Plug-in)
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#334155]">
                เช็กช่องว่างจริงก่อนขับรถเข้า ขับผ่านไม้กั้นอัตโนมัติด้วยป้ายทะเบียนโดยไม่ต้องรับบัตรกระดาษ
              </p>
              <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ใช้งานบนเว็บเบราว์เซอร์ได้ทันที • ไม่ต้องโหลดแอป</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
