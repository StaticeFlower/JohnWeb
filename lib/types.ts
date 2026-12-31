export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/* -------------------------------------------------------------------------- */
/* Identity & Auth Contracts (SPEC-identity.md)                               */
/* -------------------------------------------------------------------------- */

export interface UserProfile {
  id: string;
  phoneNumber: string;
  fullName: string | null;
  email: string | null;
  phoneVerified: boolean;
  createdAt: string;
}

export interface CreateOtpRequestPayload {
  phoneNumber: string;
}

export interface CreateOtpRequestResponse {
  challengeId: string;
  phoneNumber: string;
  refCode: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export interface CreateSessionPayload {
  challengeId: string;
  otpCode: string;
}

export interface CreateSessionResponse {
  user: UserProfile;
  isNewUser: boolean;
}

export interface UpdateUserProfilePayload {
  fullName?: string | null;
  email?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Discovery Contracts (SPEC-discovery.md)                                    */
/* -------------------------------------------------------------------------- */

export type AvailabilityStatus = "AVAILABLE" | "LIMITED" | "FULL";

export type LprVendorType =
  | "HIKVISION"
  | "DAHUA"
  | "HIP"
  | "ZKTECO"
  | "MOCK_SIMULATOR";

export type ParkingLotSortBy = "distance" | "priceAsc" | "slotsDesc";

export interface SearchParkingLotsParams {
  q?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startTime?: string;
  endTime?: string;
  availableOnly?: boolean;
  lprOnly?: boolean;
  freeBookingOnly?: boolean;
  nearTransit?: boolean;
  is24h?: boolean;
  sortBy?: ParkingLotSortBy;
  page?: number;
  pageSize?: number;
}

export interface ParkingDurationPackage {
  code?: string;
  id?: string;
  label: string;
  hours: number;
  totalPrice?: number;
  priceBaht?: number;
  bookingFee?: number;
  bookingFeeBaht?: number;
  isDayPass?: boolean;
}

export interface ParkingLotSummary {
  id: string;
  slug: string;
  name: string;
  areaName: string;
  addressHint: string;
  lat: number;
  lng: number;
  distanceMeters?: number | null;
  distanceKm?: number | null;
  totalSlots: number;
  availableSlots: number;
  limitedThreshold: number;
  availabilityStatus: AvailabilityStatus;
  hourlyRate: number;
  minBookHours: number;
  minBookPrice?: number;
  dayPassRate: number | null;
  freeBookingFee: boolean;
  gracePeriodMins: number;
  defaultZoneLabel: string;
  is24h: boolean;
  nearTransit: boolean;
  lprEnabled: boolean;
  lprTagLabel: string;
  lprVendorType?: LprVendorType;
  bookingOpen: boolean;
  lastHeartbeatAt?: string | null;
  updatedAt?: string;
}

export interface ParkingLotDetail extends ParkingLotSummary {
  packages?: ParkingDurationPackage[];
  durationPackages?: ParkingDurationPackage[];
}

export interface LotAvailabilitySnapshot {
  lotId: string;
  availableSlots: number;
  totalSlots: number;
  availabilityStatus: AvailabilityStatus;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Vehicles Contracts (SPEC-vehicles.md)                                      */
/* -------------------------------------------------------------------------- */

export type VehicleType = "SEDAN" | "SUV" | "EV";

export interface Vehicle {
  id: string;
  userId: string;
  plateNumber: string;
  plateCompact: string;
  province: string;
  vehicleType: VehicleType;
  modelColor: string | null;
  isDefault: boolean;
  lprVerified: boolean;
  lastUsedLotName: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehiclesListResponse {
  data: Vehicle[];
  maxVehicles: number;
}

export interface CreateVehicleInput {
  plateNumber: string;
  province: string;
  vehicleType?: VehicleType;
  modelColor?: string | null;
  isDefault?: boolean;
}

export interface UpdateVehicleInput {
  plateNumber?: string;
  province?: string;
  vehicleType?: VehicleType;
  modelColor?: string | null;
  isDefault?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Booking, Payment & LPR Sync Contracts (SPEC-booking-payment & SPEC-lpr)   */
/* -------------------------------------------------------------------------- */

export type BookingStatus =
  | "HOLD"
  | "PAID"
  | "ACTIVE_IN_LOT"
  | "OVERSTAY"
  | "COMPLETED"
  | "EXPIRED"
  | "CANCELLED";

export type BookingPackageType = "HOURS_2" | "HOURS_3" | "DAY_PASS";

export type PaymentType = "INITIAL" | "EXTEND" | "OVERSTAY";

export type PaymentStatus = "PENDING" | "PAID" | "EXPIRED";

export type LprSyncStatus = "PENDING" | "QUEUED" | "SYNCED" | "FAILED";

export interface PaymentTransactionDto {
  id: string;
  bookingId: string;
  type: PaymentType;
  amount: number;
  providerRef?: string;
  qrPayload: string;
  expiresAt: string;
  status: PaymentStatus;
  paidAt: string | null;
  createdAt?: string;
}

export interface PaymentStatusDto {
  id: string;
  bookingId: string;
  type?: PaymentType;
  status: PaymentStatus;
  amount: number;
  paidAt: string | null;
  expiresAt?: string;
}

export interface OverstayEstimate {
  overstayMinutes?: number;
  overstayHours: number;
  amount: number;
  unpaidAmount?: number;
  exitGraceEndsAt?: string;
  hourlyRate?: number;
}

export interface BookingLotInfo {
  id: string;
  name: string;
  areaName?: string;
  addressHint?: string;
  lat: number;
  lng: number;
  hourlyRate?: number;
  gracePeriodMins?: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  lotId: string;
  lotName?: string;
  lotAreaName?: string;
  lotAddressHint?: string;
  lotLat?: number;
  lotLng?: number;
  lotHourlyRate?: number;
  vehicleId: string;
  plateSnapshot: string;
  plateCompact: string;
  province: string;
  zoneLabel: string;
  packageType: BookingPackageType;
  durationHours?: number;
  startTime: string;
  endTime: string;
  graceUntil: string;
  holdExpiresAt: string;
  enteredAt: string | null;
  exitedAt: string | null;
  baseAmount: number;
  bookingFee: number;
  extendedAmount: number;
  overstayAmount: number;
  totalAmount?: number;
  status: BookingStatus;
  backupQrToken: string;
  backupCode: string;
  lprSyncStatus?: LprSyncStatus;
  syncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingPassDto extends Booking {
  lprSyncStatus: LprSyncStatus;
  syncedAt: string | null;
  journeyStep: number;
  latestPayment: PaymentTransactionDto | null;
  payments?: PaymentTransactionDto[];
  overstayEstimate?: OverstayEstimate | null;
  canSwitchVehicle?: boolean;
  canExtend?: boolean;
  exitBufferMins?: number;
  lot?: BookingLotInfo;
}

export interface CreateBookingInput {
  lotId: string;
  vehicleId: string;
  startTime: string;
  packageType: BookingPackageType;
}

export interface CreateBookingResponse {
  booking: Booking;
  payment: PaymentTransactionDto;
}

export interface SwitchBookingVehicleInput {
  vehicleId: string;
}

export interface ExtendBookingInput {
  additionalHours: 1 | 2;
}

export interface ExtendBookingResponse {
  payment: PaymentTransactionDto;
  proposedEndTime: string;
  booking?: Booking;
}

export interface OverstayPaymentResponse {
  overstayHours: number;
  amount: number;
  payment: PaymentTransactionDto;
}

export interface SandboxPromptPayConfirmResponse {
  received: boolean;
  payment?: PaymentStatusDto;
  booking?: Booking;
}

export interface SandboxLprSyncResponse {
  syncedCount: number;
  jobs?: Array<{
    id: string;
    status: LprSyncStatus;
    syncedAt: string | null;
  }>;
}

export interface SandboxLprTriggerEventInput {
  bookingId: string;
  direction: "ENTRY" | "EXIT";
  simulateOverstay?: boolean;
}

export interface SandboxLprTriggerEventResponse {
  matchedBookingId: string | null;
  allowGateOpen: boolean;
  reason: "WHITELIST_OK" | "OVERSTAY_UNPAID" | "WALK_IN_PASS_THROUGH";
  bookingStatus?: BookingStatus;
  matchType?: "EXACT" | "FUZZY" | "NONE";
}

/* -------------------------------------------------------------------------- */
/* Notifications, History & e-Receipt Contracts (SPEC-notifications-history)  */
/* -------------------------------------------------------------------------- */

export type BookingHistoryFilterStatus = "ALL" | "ACTIVE" | "COMPLETED";

export interface BookingHistoryItem {
  id: string;
  bookingCode: string;
  lotId: string;
  lotName: string;
  areaName?: string;
  zoneLabel?: string;
  vehicleId?: string;
  plateNumber: string;
  plateCompact?: string;
  plateSnapshot?: string;
  province?: string;
  packageType: BookingPackageType;
  durationHours?: number;
  startTime: string;
  endTime: string;
  enteredAt?: string | null;
  exitedAt?: string | null;
  baseAmount?: number;
  bookingFee: number;
  extendedAmount?: number;
  overstayAmount?: number;
  totalAmount: number;
  status: BookingStatus;
  hasReceipt?: boolean;
  receiptNumber?: string | null;
  createdAt: string;
}

export type BookingHistoryItemDto = BookingHistoryItem;

export interface ParkingSummary {
  totalBookings: number;
  estimatedFeeSavedThb: number;
  totalHoursParked: number;
  benchmarkBookingFeeThb?: number;
}

export interface NotificationPreferences {
  notifyPreExpirySms: boolean;
  notifyOverstaySms: boolean;
  notifyReceiptEmail: boolean;
}

export type UpdateNotificationPreferencesInput =
  Partial<NotificationPreferences>;

export type NotificationChannel = "SMS" | "WEB" | "EMAIL";

export type NotificationEventType =
  | "PRE_EXPIRY_15M"
  | "OVERSTAY_ALERT"
  | "PAYMENT_RECEIPT";

export type NotificationLogStatus = "SENT" | "SKIPPED_BY_PREF" | "FAILED";

export interface NotificationLogItem {
  id: string;
  userId?: string;
  bookingId: string;
  channel: NotificationChannel;
  eventType: NotificationEventType;
  recipient: string;
  payloadText: string;
  status: NotificationLogStatus;
  sentAt: string | null;
  createdAt: string;
}

export interface ReceiptLineItem {
  type: PaymentType;
  label: string;
  amount: number;
  paidAt?: string | null;
  providerRef?: string | null;
}

export interface ReceiptDto {
  id?: string;
  receiptNumber: string;
  bookingId: string;
  bookingCode: string;
  lotId?: string;
  lotName: string;
  areaName?: string;
  lotAddressHint?: string;
  zoneLabel?: string;
  plateNumber: string;
  province: string;
  startTime: string;
  endTime: string;
  lineItems: ReceiptLineItem[];
  bookingFee: number;
  totalAmount: number;
  paymentMethod: string;
  issuedAt: string;
  updatedAt?: string;
}
