"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getAvailabilityStreamUrl, parkingLotsApi } from "@/lib/api-client";
import type {
  AvailabilityStatus,
  LiveConnectionState,
  LotAvailabilitySnapshot,
} from "../types";

interface UseLiveAvailabilityOptions {
  lotIds: string[];
  selectedLotId: string | null;
  enabled?: boolean;
  onAvailabilityUpdate: (snapshot: LotAvailabilitySnapshot) => void;
  onFallbackPoll: () => Promise<void> | void;
}

interface UseLiveAvailabilityResult {
  connectionState: LiveConnectionState;
  lastEventAt: string | null;
}

const POLLING_INTERVAL_MS = 5000;
const SSE_RECONNECT_MS = 20000;

function isValidStatus(value: unknown): value is AvailabilityStatus {
  return value === "AVAILABLE" || value === "LIMITED" || value === "FULL";
}

function parseAvailabilityPayload(
  rawData: string,
): LotAvailabilitySnapshot | null {
  try {
    const parsed: unknown = JSON.parse(rawData);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (
      typeof record.lotId !== "string" ||
      typeof record.availableSlots !== "number" ||
      typeof record.totalSlots !== "number" ||
      !isValidStatus(record.availabilityStatus)
    ) {
      return null;
    }

    return {
      lotId: record.lotId,
      availableSlots: record.availableSlots,
      totalSlots: record.totalSlots,
      availabilityStatus: record.availabilityStatus,
      updatedAt:
        typeof record.updatedAt === "string"
          ? record.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/**
 * Subscribes to GET /api/v1/parking-lots/availability-stream via SSE,
 * and automatically falls back to 5-second HTTP polling if SSE disconnects.
 */
export function useLiveAvailability({
  lotIds,
  selectedLotId,
  enabled = true,
  onAvailabilityUpdate,
  onFallbackPoll,
}: UseLiveAvailabilityOptions): UseLiveAvailabilityResult {
  const [connectionState, setConnectionState] =
    useState<LiveConnectionState>("connecting");
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);
  const [reconnectTick, setReconnectTick] = useState(0);

  const onUpdateRef = useRef(onAvailabilityUpdate);
  const onFallbackPollRef = useRef(onFallbackPoll);
  const selectedLotIdRef = useRef(selectedLotId);

  useEffect(() => {
    onUpdateRef.current = onAvailabilityUpdate;
    onFallbackPollRef.current = onFallbackPoll;
    selectedLotIdRef.current = selectedLotId;
  }, [onAvailabilityUpdate, onFallbackPoll, selectedLotId]);

  const stableLotIdsKey = useMemo(
    () => [...new Set(lotIds)].sort().join(","),
    [lotIds],
  );

  // Manage SSE subscription lifecycle (cleans up automatically on unmount or React Activity hide)
  useEffect(() => {
    if (!enabled) return;

    if (typeof EventSource === "undefined") {
      const timer = window.setTimeout(() => setConnectionState("polling"), 0);
      return () => window.clearTimeout(timer);
    }

    const ids = stableLotIdsKey ? stableLotIdsKey.split(",") : undefined;
    const streamUrl = getAvailabilityStreamUrl(ids);

    let closed = false;
    let reconnectTimer: number | null = null;
    const eventSource = new EventSource(streamUrl);

    const handleMessageData = (raw: string) => {
      if (closed) return;
      const snapshot = parseAvailabilityPayload(raw);
      if (!snapshot) return;
      setConnectionState("sse");
      setLastEventAt(snapshot.updatedAt);
      onUpdateRef.current(snapshot);
    };

    const handleAvailabilityEvent = (event: MessageEvent<string>) => {
      handleMessageData(event.data);
    };

    eventSource.onopen = () => {
      if (!closed) {
        setConnectionState("sse");
      }
    };

    eventSource.addEventListener(
      "availability",
      handleAvailabilityEvent as EventListener,
    );
    eventSource.onmessage = handleAvailabilityEvent;

    eventSource.onerror = () => {
      if (closed) return;
      eventSource.close();
      setConnectionState("polling");
      if (reconnectTimer === null) {
        reconnectTimer = window.setTimeout(() => {
          if (!closed) {
            setReconnectTick((tick) => tick + 1);
          }
        }, SSE_RECONNECT_MS);
      }
    };

    return () => {
      closed = true;
      eventSource.removeEventListener(
        "availability",
        handleAvailabilityEvent as EventListener,
      );
      eventSource.close();
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
    };
  }, [enabled, stableLotIdsKey, reconnectTick]);

  // Automatic 5-second HTTP polling fallback whenever SSE is not connected
  useEffect(() => {
    if (!enabled || connectionState !== "polling") return;

    let active = true;

    const runPoll = async () => {
      if (!active) return;
      const currentSelectedId = selectedLotIdRef.current;
      try {
        if (currentSelectedId) {
          const snapshot =
            await parkingLotsApi.getAvailability(currentSelectedId);
          if (active) {
            setLastEventAt(snapshot.updatedAt);
            onUpdateRef.current(snapshot);
          }
        }
        await onFallbackPollRef.current();
      } catch {
        // Silent retry on next 5-second tick
      }
    };

    const intervalId = window.setInterval(() => {
      void runPoll();
    }, POLLING_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [enabled, connectionState]);

  return {
    connectionState,
    lastEventAt,
  };
}
