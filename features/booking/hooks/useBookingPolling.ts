"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, bookingsApi, paymentsApi } from "@/lib/api-client";
import type { BookingPassDto, PaymentStatusDto } from "@/lib/types";

export function notifyBookingsChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("jh:bookings-changed"));
  }
}

export function useCountdown(expiresAtIso: string | null): {
  remainingSeconds: number | null;
  isExpired: boolean;
} {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAtIso) {
      return;
    }

    const tick = () => {
      setNowMs(Date.now());
    };

    const immediate = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [expiresAtIso]);

  if (!expiresAtIso || nowMs === null) {
    return { remainingSeconds: null, isExpired: false };
  }

  const targetMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { remainingSeconds: null, isExpired: false };
  }

  const remainingSeconds = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  return {
    remainingSeconds,
    isExpired: remainingSeconds <= 0,
  };
}

interface UsePaymentPollingOptions {
  paymentId: string | null;
  enabled: boolean;
  intervalMs?: number;
  onPaid: (payment: PaymentStatusDto) => void;
  onExpired?: (payment: PaymentStatusDto) => void;
}

export function usePaymentPolling({
  paymentId,
  enabled,
  intervalMs = 2000,
  onPaid,
  onExpired,
}: UsePaymentPollingOptions): {
  status: PaymentStatusDto["status"] | null;
  isChecking: boolean;
  lastError: string | null;
} {
  const [status, setStatus] = useState<PaymentStatusDto["status"] | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const onPaidRef = useRef(onPaid);
  const onExpiredRef = useRef(onExpired);

  useEffect(() => {
    onPaidRef.current = onPaid;
    onExpiredRef.current = onExpired;
  }, [onPaid, onExpired]);

  useEffect(() => {
    if (!enabled || !paymentId) {
      return;
    }

    let active = true;
    let settled = false;

    const pollOnce = async () => {
      if (!active || settled) return;
      setIsChecking(true);
      try {
        const res = await paymentsApi.getById(paymentId);
        if (!active || settled) return;
        setStatus(res.status);
        setLastError(null);

        if (res.status === "PAID") {
          settled = true;
          notifyBookingsChanged();
          onPaidRef.current(res);
        } else if (res.status === "EXPIRED") {
          settled = true;
          notifyBookingsChanged();
          onExpiredRef.current?.(res);
        }
      } catch (err) {
        if (!active || settled) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setLastError("ไม่พบรายการชำระเงินนี้");
        }
      } finally {
        if (active) {
          setIsChecking(false);
        }
      }
    };

    const timer = window.setInterval(() => {
      void pollOnce();
    }, intervalMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [paymentId, enabled, intervalMs]);

  return { status, isChecking, lastError };
}

export interface UseBookingPassResult {
  booking: BookingPassDto | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  errorCode: string | null;
  refresh: () => Promise<BookingPassDto | null>;
}

const POLLABLE_STATUSES = new Set(["HOLD", "PAID", "ACTIVE_IN_LOT", "OVERSTAY"]);

export function useBookingPass(
  bookingId: string | null,
  enabled: boolean,
): UseBookingPassResult {
  const [booking, setBooking] = useState<BookingPassDto | null>(null);
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const fetchPass = useCallback(
    async (silent = false): Promise<BookingPassDto | null> => {
      if (!bookingId || !enabled) return null;
      if (silent) {
        setIsRefreshing(true);
      }
      try {
        const data = await bookingsApi.getById(bookingId);
        setBooking(data);
        setLoadedForId(bookingId);
        setError(null);
        setErrorCode(null);
        return data;
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดข้อมูลบัตรผ่าน LPR ได้ กรุณาลองใหม่อีกครั้ง";
        const code = err instanceof ApiClientError ? err.code : "UNKNOWN_ERROR";
        setError(msg);
        setErrorCode(code);
        setLoadedForId(bookingId);
        return null;
      } finally {
        if (silent) {
          setIsRefreshing(false);
        }
      }
    },
    [bookingId, enabled],
  );

  useEffect(() => {
    if (!bookingId || !enabled) return;
    let active = true;

    bookingsApi
      .getById(bookingId)
      .then((data) => {
        if (!active) return;
        setBooking(data);
        setLoadedForId(bookingId);
        setError(null);
        setErrorCode(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดข้อมูลบัตรผ่าน LPR ได้ กรุณาลองใหม่อีกครั้ง";
        const code = err instanceof ApiClientError ? err.code : "UNKNOWN_ERROR";
        setBooking(null);
        setLoadedForId(bookingId);
        setError(msg);
        setErrorCode(code);
      });

    return () => {
      active = false;
    };
  }, [bookingId, enabled]);

  const currentBooking =
    bookingId && booking?.id === bookingId ? booking : null;

  const shouldPoll =
    enabled &&
    Boolean(bookingId) &&
    currentBooking !== null &&
    (POLLABLE_STATUSES.has(currentBooking.status) ||
      currentBooking.lprSyncStatus !== "SYNCED");

  useEffect(() => {
    if (!shouldPoll || !bookingId) return;
    let active = true;

    const timer = window.setInterval(() => {
      bookingsApi
        .getById(bookingId)
        .then((data) => {
          if (!active) return;
          setBooking(data);
          setError(null);
          setErrorCode(null);
        })
        .catch(() => {
          // Keep current state on background poll failure
        });
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [shouldPoll, bookingId]);

  const isLoading = enabled && Boolean(bookingId) && loadedForId !== bookingId;

  return {
    booking: currentBooking,
    isLoading,
    isRefreshing,
    error: loadedForId === bookingId ? error : null,
    errorCode: loadedForId === bookingId ? errorCode : null,
    refresh: () => fetchPass(true),
  };
}
