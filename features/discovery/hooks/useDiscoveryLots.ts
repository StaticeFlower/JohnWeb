"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiClientError, parkingLotsApi } from "@/lib/api-client";
import { DEFAULT_SILOM_COORDS } from "../map-projection";
import type {
  Coordinates,
  DiscoveryFilterState,
  LiveConnectionState,
  LotAvailabilitySnapshot,
  PaginationMeta,
  ParkingLotDetail,
  ParkingLotSortBy,
  ParkingLotSummary,
} from "../types";
import { useLiveAvailability } from "./useLiveAvailability";

export type GeoStatus = "default" | "locating" | "gps" | "denied";

export interface UseDiscoveryLotsResult {
  lots: ParkingLotSummary[];
  pagination: PaginationMeta | null;
  filters: DiscoveryFilterState;
  searchInput: string;
  selectedLotId: string | null;
  selectedLot: ParkingLotSummary | null;
  selectedLotDetail: ParkingLotDetail | null;
  isLoadingList: boolean;
  isRefreshingList: boolean;
  isLoadingDetail: boolean;
  listError: string | null;
  detailError: string | null;
  referenceCoords: Coordinates;
  geoStatus: GeoStatus;
  geoMessage: string | null;
  connectionState: LiveConnectionState;
  lastEventAt: string | null;
  hasActiveBooleanFilters: boolean;
  setSearchInput: (value: string) => void;
  submitSearch: (overrideQuery?: string) => void;
  toggleBooleanFilter: (
    key:
      | "availableOnly"
      | "lprOnly"
      | "freeBookingOnly"
      | "nearTransit"
      | "is24h",
  ) => void;
  resetBooleanFilters: () => void;
  resetAllFilters: () => void;
  setSortBy: (sortBy: ParkingLotSortBy) => void;
  setTimeSlotId: (timeSlotId: string) => void;
  selectLot: (lotId: string) => void;
  requestGeolocation: () => void;
  resetLocationToSilom: () => void;
  retryList: () => void;
}

const INITIAL_FILTERS: DiscoveryFilterState = {
  q: "",
  availableOnly: false,
  lprOnly: false,
  freeBookingOnly: false,
  nearTransit: false,
  is24h: false,
  sortBy: "distance",
  timeSlotId: "today-13-15",
};

interface ListFetchState {
  resolvedKey: string | null;
  lots: ParkingLotSummary[];
  pagination: PaginationMeta | null;
  error: string | null;
  hasLoadedOnce: boolean;
}

interface DetailFetchState {
  resolvedLotId: string | null;
  detail: ParkingLotDetail | null;
  error: string | null;
}

function mergeAvailabilityIntoLot<T extends ParkingLotSummary>(
  lot: T,
  patch: LotAvailabilitySnapshot | undefined,
): T {
  if (!patch) return lot;
  return {
    ...lot,
    availableSlots: patch.availableSlots,
    totalSlots: patch.totalSlots,
    availabilityStatus: patch.availabilityStatus,
    updatedAt: patch.updatedAt,
  };
}

export function useDiscoveryLots(): UseDiscoveryLotsResult {
  const [filters, setFilters] = useState<DiscoveryFilterState>(INITIAL_FILTERS);
  const [searchInput, setSearchInputState] = useState("");
  const [referenceCoords, setReferenceCoords] =
    useState<Coordinates>(DEFAULT_SILOM_COORDS);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("default");
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [listState, setListState] = useState<ListFetchState>({
    resolvedKey: null,
    lots: [],
    pagination: null,
    error: null,
    hasLoadedOnce: false,
  });

  const [manualSelectedLotId, setManualSelectedLotId] = useState<string | null>(
    null,
  );
  const [detailState, setDetailState] = useState<DetailFetchState>({
    resolvedLotId: null,
    detail: null,
    error: null,
  });

  const [livePatches, setLivePatches] = useState<
    Record<string, LotAvailabilitySnapshot>
  >({});

  const listQueryParams = useMemo(
    () => ({
      q: filters.q.trim() || undefined,
      lat: referenceCoords.lat,
      lng: referenceCoords.lng,
      radiusKm: 15,
      availableOnly: filters.availableOnly,
      lprOnly: filters.lprOnly,
      freeBookingOnly: filters.freeBookingOnly,
      nearTransit: filters.nearTransit,
      is24h: filters.is24h,
      sortBy: filters.sortBy,
      page: 1,
      pageSize: 20,
    }),
    [filters, referenceCoords],
  );

  const activeQueryKey = useMemo(
    () => `${JSON.stringify(listQueryParams)}#${retryNonce}`,
    [listQueryParams, retryNonce],
  );

  const latestParamsRef = useRef(listQueryParams);
  const latestKeyRef = useRef(activeQueryKey);

  useEffect(() => {
    latestParamsRef.current = listQueryParams;
    latestKeyRef.current = activeQueryKey;
  }, [listQueryParams, activeQueryKey]);

  // Fetch parking lots whenever query params or retry nonce change
  useEffect(() => {
    let active = true;

    parkingLotsApi
      .list(listQueryParams)
      .then((response) => {
        if (!active) return;
        setListState({
          resolvedKey: activeQueryKey,
          lots: response.data,
          pagination: response.pagination,
          error: null,
          hasLoadedOnce: true,
        });
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : "ไม่สามารถโหลดข้อมูลลานจอดได้ กรุณาลองใหม่อีกครั้ง";
        setListState((prev) => ({
          ...prev,
          resolvedKey: activeQueryKey,
          error: message,
        }));
      });

    return () => {
      active = false;
    };
  }, [listQueryParams, activeQueryKey]);

  // Debounce search text slightly so typing stays fluid
  const setSearchInput = useCallback((value: string) => {
    setSearchInputState(value);
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.q) return;
    const timer = window.setTimeout(() => {
      setFilters((prev) =>
        prev.q === trimmed ? prev : { ...prev, q: trimmed },
      );
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput, filters.q]);

  const submitSearch = useCallback(
    (overrideQuery?: string) => {
      const nextQ = (overrideQuery ?? searchInput).trim();
      if (overrideQuery !== undefined) {
        setSearchInputState(overrideQuery);
      }
      setFilters((prev) => ({ ...prev, q: nextQ }));
    },
    [searchInput],
  );

  // Resolve effective selected lot ID without cascading effects
  const selectedLotId = useMemo(() => {
    if (
      manualSelectedLotId &&
      listState.lots.some((item) => item.id === manualSelectedLotId)
    ) {
      return manualSelectedLotId;
    }
    return listState.lots[0]?.id ?? null;
  }, [manualSelectedLotId, listState.lots]);

  // Fetch detailed package info whenever selectedLotId changes
  useEffect(() => {
    if (!selectedLotId) return;

    let active = true;
    const targetId = selectedLotId;

    parkingLotsApi
      .getById(targetId)
      .then((detail) => {
        if (!active) return;
        setDetailState({
          resolvedLotId: targetId,
          detail,
          error: null,
        });
      })
      .catch((error) => {
        if (!active) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : "ไม่สามารถโหลดรายละเอียดแพ็กเกจของลานนี้ได้";
        setDetailState({
          resolvedLotId: targetId,
          detail: null,
          error: message,
        });
      });

    return () => {
      active = false;
    };
  }, [selectedLotId]);

  const handleAvailabilityUpdate = useCallback(
    (snapshot: LotAvailabilitySnapshot) => {
      setLivePatches((prev) => ({
        ...prev,
        [snapshot.lotId]: snapshot,
      }));
    },
    [],
  );

  const handleFallbackPoll = useCallback(async () => {
    try {
      const response = await parkingLotsApi.list(latestParamsRef.current);
      setListState((prev) => ({
        ...prev,
        resolvedKey: latestKeyRef.current,
        lots: response.data,
        pagination: response.pagination,
        error: null,
        hasLoadedOnce: true,
      }));
    } catch {
      // Silent retry on next 5-second interval
    }
  }, []);

  const lotIds = useMemo(
    () => listState.lots.map((lot) => lot.id),
    [listState.lots],
  );

  const { connectionState, lastEventAt } = useLiveAvailability({
    lotIds,
    selectedLotId,
    enabled: listState.error === null,
    onAvailabilityUpdate: handleAvailabilityUpdate,
    onFallbackPoll: handleFallbackPoll,
  });

  const lots = useMemo(
    () =>
      listState.lots.map((lot) =>
        mergeAvailabilityIntoLot(lot, livePatches[lot.id]),
      ),
    [listState.lots, livePatches],
  );

  const selectedLot = useMemo(
    () => lots.find((lot) => lot.id === selectedLotId) ?? null,
    [lots, selectedLotId],
  );

  const selectedLotDetail = useMemo(() => {
    if (!selectedLotId || detailState.resolvedLotId !== selectedLotId) {
      return null;
    }
    if (!detailState.detail) return null;
    return mergeAvailabilityIntoLot(
      detailState.detail,
      livePatches[detailState.detail.id],
    );
  }, [selectedLotId, detailState, livePatches]);

  const isLoadingList =
    !listState.hasLoadedOnce && listState.resolvedKey !== activeQueryKey;
  const isRefreshingList =
    listState.hasLoadedOnce && listState.resolvedKey !== activeQueryKey;
  const isLoadingDetail =
    selectedLotId !== null && detailState.resolvedLotId !== selectedLotId;
  const detailError =
    selectedLotId !== null && detailState.resolvedLotId === selectedLotId
      ? detailState.error
      : null;

  const hasActiveBooleanFilters =
    filters.availableOnly ||
    filters.lprOnly ||
    filters.freeBookingOnly ||
    filters.nearTransit ||
    filters.is24h;

  const toggleBooleanFilter = useCallback(
    (
      key:
        | "availableOnly"
        | "lprOnly"
        | "freeBookingOnly"
        | "nearTransit"
        | "is24h",
    ) => {
      setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
    },
    [],
  );

  const resetBooleanFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      availableOnly: false,
      lprOnly: false,
      freeBookingOnly: false,
      nearTransit: false,
      is24h: false,
    }));
  }, []);

  const resetAllFilters = useCallback(() => {
    setSearchInputState("");
    setFilters(INITIAL_FILTERS);
  }, []);

  const setSortBy = useCallback((sortBy: ParkingLotSortBy) => {
    setFilters((prev) => ({ ...prev, sortBy }));
  }, []);

  const setTimeSlotId = useCallback((timeSlotId: string) => {
    setFilters((prev) => ({ ...prev, timeSlotId }));
  }, []);

  const selectLot = useCallback((lotId: string) => {
    setManualSelectedLotId(lotId);
  }, []);

  const resetLocationToSilom = useCallback(() => {
    setReferenceCoords(DEFAULT_SILOM_COORDS);
    setGeoStatus("default");
    setGeoMessage("รีเซ็ตตำแหน่งอ้างอิงเป็นย่านสีลม–สาทร (BTS ศาลาแดง)");
  }, []);

  const requestGeolocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setReferenceCoords(DEFAULT_SILOM_COORDS);
      setGeoStatus("denied");
      setGeoMessage(
        "เบราว์เซอร์ไม่รองรับ GPS • ใช้พิกัดเริ่มต้นย่านสีลม–สาทรแทน",
      );
      return;
    }

    setGeoStatus("locating");
    setGeoMessage("กำลังค้นหาตำแหน่งปัจจุบัน...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setReferenceCoords({ lat: latitude, lng: longitude });
        setGeoStatus("gps");
        setGeoMessage("อัปเดตระยะทางจากตำแหน่ง GPS ปัจจุบันแล้ว");
      },
      () => {
        setReferenceCoords(DEFAULT_SILOM_COORDS);
        setGeoStatus("denied");
        setGeoMessage(
          "ไม่ได้เปิดสิทธิ์ GPS • แสดงแผนที่และระยะทางจากย่านสีลม–สาทรแทน",
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 6000,
        maximumAge: 60000,
      },
    );
  }, []);

  const retryList = useCallback(() => {
    setRetryNonce((prev) => prev + 1);
  }, []);

  return {
    lots,
    pagination: listState.pagination,
    filters,
    searchInput,
    selectedLotId,
    selectedLot,
    selectedLotDetail,
    isLoadingList,
    isRefreshingList,
    isLoadingDetail,
    listError: listState.error,
    detailError,
    referenceCoords,
    geoStatus,
    geoMessage,
    connectionState,
    lastEventAt,
    hasActiveBooleanFilters,
    setSearchInput,
    submitSearch,
    toggleBooleanFilter,
    resetBooleanFilters,
    resetAllFilters,
    setSortBy,
    setTimeSlotId,
    selectLot,
    requestGeolocation,
    resetLocationToSilom,
    retryList,
  };
}
