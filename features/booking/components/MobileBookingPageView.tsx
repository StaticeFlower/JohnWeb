"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { ApiClientError, parkingLotsApi } from "@/lib/api-client";
import type { ParkingLotDetail } from "@/lib/types";
import { BookingCheckoutFlow } from "./BookingCheckoutFlow";

interface MobileBookingPageViewProps {
  lotId: string;
}

export function MobileBookingPageView({ lotId }: MobileBookingPageViewProps) {
  const [detail, setDetail] = useState<ParkingLotDetail | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLot = useCallback(async () => {
    try {
      const data = await parkingLotsApi.getById(lotId);
      setDetail(data);
      setLoadedId(lotId);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "ไม่สามารถโหลดรายละเอียดลานจอดรถนี้ได้",
      );
      setLoadedId(lotId);
    }
  }, [lotId]);

  useEffect(() => {
    let active = true;
    parkingLotsApi
      .getById(lotId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setLoadedId(lotId);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDetail(null);
        setError(
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดรายละเอียดลานจอดรถนี้ได้",
        );
        setLoadedId(lotId);
      });

    return () => {
      active = false;
    };
  }, [lotId]);

  const isLoading = loadedId !== lotId;
  const activeDetail = loadedId === lotId ? detail : null;

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#1D4ED8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>กลับไปแผนที่ค้นหาลานจอด</span>
        </Link>
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="กำลังโหลดหน้าจองล่วงหน้า"
          className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5"
        >
          <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
          <div className="h-7 w-3/4 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-3 gap-2">
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          </div>
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-12 animate-pulse rounded-xl bg-slate-200" />
        </div>
      ) : error || !activeDetail ? (
        <section
          role="alert"
          className="rounded-2xl border border-[#FECACA] bg-white p-6 text-center shadow-xs"
        >
          <AlertCircle
            className="mx-auto h-10 w-10 text-[#DC2626]"
            aria-hidden="true"
          />
          <h1 className="mt-3 text-base font-bold text-[#0F294A]">
            ไม่พบลานจอดรถที่ต้องการจอง
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            {error ?? "ลานจอดนี้อาจถูกปิดใช้งานหรือรหัสลานไม่ถูกต้อง"}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void loadLot()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลองโหลดใหม่</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0F294A]"
            >
              กลับไปเลือกลานจอดอื่น
            </Link>
          </div>
        </section>
      ) : (
        <BookingCheckoutFlow
          lot={activeDetail}
          detail={activeDetail}
          isLoadingDetail={false}
          detailError={null}
          mode="page"
        />
      )}
    </div>
  );
}
