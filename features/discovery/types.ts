import type {
  AvailabilityStatus,
  LotAvailabilitySnapshot,
  LprVendorType,
  PaginatedResponse,
  PaginationMeta,
  ParkingLotDetail,
  ParkingLotSortBy,
  ParkingLotSummary,
} from "@/lib/types";

export type {
  AvailabilityStatus,
  LotAvailabilitySnapshot,
  LprVendorType,
  PaginatedResponse,
  PaginationMeta,
  ParkingLotDetail,
  ParkingLotSortBy,
  ParkingLotSummary,
};

export interface NormalizedParkingPackage {
  id: string;
  packageType: string;
  label: string;
  durationHours: number;
  baseAmount: number;
  bookingFee: number;
  totalAmount: number;
  freeBookingFee: boolean;
}

export interface DiscoveryFilterState {
  q: string;
  availableOnly: boolean;
  lprOnly: boolean;
  freeBookingOnly: boolean;
  nearTransit: boolean;
  is24h: boolean;
  sortBy: ParkingLotSortBy;
  timeSlotId: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export type LiveConnectionState = "connecting" | "sse" | "polling" | "offline";
