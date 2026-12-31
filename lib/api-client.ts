import type {
  ApiErrorResponse,
  BookingHistoryFilterStatus,
  BookingHistoryItem,
  BookingPassDto,
  CreateBookingInput,
  CreateBookingResponse,
  CreateOtpRequestPayload,
  CreateOtpRequestResponse,
  CreateSessionPayload,
  CreateSessionResponse,
  CreateVehicleInput,
  ExtendBookingInput,
  ExtendBookingResponse,
  LotAvailabilitySnapshot,
  NotificationLogItem,
  NotificationPreferences,
  OverstayPaymentResponse,
  PaginatedResponse,
  ParkingLotDetail,
  ParkingLotSummary,
  ParkingSummary,
  PaymentStatusDto,
  ReceiptDto,
  SandboxLprSyncResponse,
  SandboxLprTriggerEventInput,
  SandboxLprTriggerEventResponse,
  SandboxPromptPayConfirmResponse,
  SearchParkingLotsParams,
  SwitchBookingVehicleInput,
  UpdateNotificationPreferencesInput,
  UpdateUserProfilePayload,
  UpdateVehicleInput,
  UserProfile,
  Vehicle,
  VehiclesListResponse,
} from "./types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
).replace(/\/+$/, "");

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    searchParams.set(key, String(value));
  }
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== "object" || value === null) return false;
  const err = (value as Record<string, unknown>).error;
  if (typeof err !== "object" || err === null) return false;
  const record = err as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

export interface ApiFetchOptions extends RequestInit {
  idempotencyKey?: string;
}

export function createIdempotencyKey(prefix = "jh"): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function apiFetch<T>(
  path: string,
  init: ApiFetchOptions = {},
): Promise<T> {
  const { idempotencyKey, ...requestInit } = init;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers = new Headers(requestInit.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (idempotencyKey) {
    headers.set("Idempotency-Key", idempotencyKey);
  }
  if (
    requestInit.body !== undefined &&
    !(requestInit.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...requestInit,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      0,
      "NETWORK_ERROR",
      "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  let parsedBody: unknown = null;
  if (contentType.includes("application/json")) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    if (isApiErrorResponse(parsedBody)) {
      throw new ApiClientError(
        response.status,
        parsedBody.error.code,
        parsedBody.error.message,
        parsedBody.error.details,
      );
    }
    throw new ApiClientError(
      response.status,
      `HTTP_${response.status}`,
      "เกิดข้อผิดพลาดในการสื่อสารกับเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง",
    );
  }

  return parsedBody as T;
}

export function getAvailabilityStreamUrl(lotIds?: string[]): string {
  const query =
    lotIds && lotIds.length > 0
      ? buildQueryString({ lotIds: lotIds.join(",") })
      : "";
  return `${API_BASE_URL}/parking-lots/availability-stream${query}`;
}

export const authApi = {
  requestOtp(
    payload: CreateOtpRequestPayload,
  ): Promise<CreateOtpRequestResponse> {
    return apiFetch<CreateOtpRequestResponse>("/auth/otp-requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  verifyOtp(payload: CreateSessionPayload): Promise<CreateSessionResponse> {
    return apiFetch<CreateSessionResponse>("/auth/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<void> {
    return apiFetch<void>("/auth/sessions/current", {
      method: "DELETE",
    });
  },
};

export const usersApi = {
  getMe(): Promise<UserProfile> {
    return apiFetch<UserProfile>("/users/me", {
      method: "GET",
      cache: "no-store",
    });
  },

  updateMe(payload: UpdateUserProfilePayload): Promise<UserProfile> {
    return apiFetch<UserProfile>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
};

export const parkingLotsApi = {
  list(
    params: SearchParkingLotsParams = {},
  ): Promise<PaginatedResponse<ParkingLotSummary>> {
    const query = buildQueryString({
      q: params.q,
      lat: params.lat,
      lng: params.lng,
      radiusKm: params.radiusKm,
      startTime: params.startTime,
      endTime: params.endTime,
      availableOnly: params.availableOnly || undefined,
      lprOnly: params.lprOnly || undefined,
      freeBookingOnly: params.freeBookingOnly || undefined,
      nearTransit: params.nearTransit || undefined,
      is24h: params.is24h || undefined,
      sortBy: params.sortBy,
      page: params.page,
      pageSize: params.pageSize,
    });
    return apiFetch<PaginatedResponse<ParkingLotSummary>>(
      `/parking-lots${query}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },

  getById(lotId: string): Promise<ParkingLotDetail> {
    return apiFetch<ParkingLotDetail>(
      `/parking-lots/${encodeURIComponent(lotId)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },

  getAvailability(lotId: string): Promise<LotAvailabilitySnapshot> {
    return apiFetch<LotAvailabilitySnapshot>(
      `/parking-lots/${encodeURIComponent(lotId)}/availability`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },
};

export const vehiclesApi = {
  list(): Promise<VehiclesListResponse> {
    return apiFetch<VehiclesListResponse>("/vehicles", {
      method: "GET",
      cache: "no-store",
    });
  },

  create(payload: CreateVehicleInput): Promise<Vehicle> {
    return apiFetch<Vehicle>("/vehicles", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(vehicleId: string, payload: UpdateVehicleInput): Promise<Vehicle> {
    return apiFetch<Vehicle>(`/vehicles/${encodeURIComponent(vehicleId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  remove(vehicleId: string): Promise<void> {
    return apiFetch<void>(`/vehicles/${encodeURIComponent(vehicleId)}`, {
      method: "DELETE",
    });
  },
};

export interface ListBookingsParams {
  status?: BookingHistoryFilterStatus;
  page?: number;
  pageSize?: number;
}

export const bookingsApi = {
  create(
    payload: CreateBookingInput,
    idempotencyKey: string,
  ): Promise<CreateBookingResponse> {
    return apiFetch<CreateBookingResponse>("/bookings", {
      method: "POST",
      idempotencyKey,
      body: JSON.stringify(payload),
    });
  },

  list(
    params: ListBookingsParams = {},
  ): Promise<PaginatedResponse<BookingHistoryItem>> {
    const query = buildQueryString({
      status: params.status,
      page: params.page,
      pageSize: params.pageSize,
    });
    return apiFetch<PaginatedResponse<BookingHistoryItem>>(
      `/bookings${query}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },

  getById(bookingId: string): Promise<BookingPassDto> {
    return apiFetch<BookingPassDto>(
      `/bookings/${encodeURIComponent(bookingId)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },

  switchVehicle(
    bookingId: string,
    payload: SwitchBookingVehicleInput,
  ): Promise<BookingPassDto> {
    return apiFetch<BookingPassDto>(
      `/bookings/${encodeURIComponent(bookingId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
  },

  extend(
    bookingId: string,
    payload: ExtendBookingInput,
    idempotencyKey: string,
  ): Promise<ExtendBookingResponse> {
    return apiFetch<ExtendBookingResponse>(
      `/bookings/${encodeURIComponent(bookingId)}/extensions`,
      {
        method: "POST",
        idempotencyKey,
        body: JSON.stringify(payload),
      },
    );
  },

  createOverstayPayment(
    bookingId: string,
    idempotencyKey: string,
  ): Promise<OverstayPaymentResponse> {
    return apiFetch<OverstayPaymentResponse>(
      `/bookings/${encodeURIComponent(bookingId)}/overstay-payments`,
      {
        method: "POST",
        idempotencyKey,
        body: JSON.stringify({}),
      },
    );
  },

  getReceipt(bookingId: string): Promise<ReceiptDto> {
    return apiFetch<ReceiptDto>(
      `/bookings/${encodeURIComponent(bookingId)}/receipt`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },
};

export const paymentsApi = {
  getById(paymentId: string): Promise<PaymentStatusDto> {
    return apiFetch<PaymentStatusDto>(
      `/payments/${encodeURIComponent(paymentId)}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },
};

export const sandboxApi = {
  confirmPromptPay(
    paymentId: string,
  ): Promise<SandboxPromptPayConfirmResponse> {
    return apiFetch<SandboxPromptPayConfirmResponse>(
      `/sandbox/promptpay/${encodeURIComponent(paymentId)}/confirm`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    );
  },

  syncLprNow(lotId: string): Promise<SandboxLprSyncResponse> {
    return apiFetch<SandboxLprSyncResponse>(
      `/sandbox/lpr-simulator/${encodeURIComponent(lotId)}/sync-now`,
      {
        method: "POST",
        body: JSON.stringify({}),
      },
    );
  },

  triggerLprEvent(
    lotId: string,
    payload: SandboxLprTriggerEventInput,
  ): Promise<SandboxLprTriggerEventResponse> {
    return apiFetch<SandboxLprTriggerEventResponse>(
      `/sandbox/lpr-simulator/${encodeURIComponent(lotId)}/trigger-event`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
  },
};

export const notificationsHistoryApi = {
  listBookings(
    params: ListBookingsParams = {},
  ): Promise<PaginatedResponse<BookingHistoryItem>> {
    return bookingsApi.list(params);
  },

  getParkingSummary(): Promise<ParkingSummary> {
    return apiFetch<ParkingSummary>("/users/me/parking-summary", {
      method: "GET",
      cache: "no-store",
    });
  },

  getReceipt(bookingId: string): Promise<ReceiptDto> {
    return bookingsApi.getReceipt(bookingId);
  },

  getNotificationPreferences(): Promise<NotificationPreferences> {
    return apiFetch<NotificationPreferences>(
      "/users/me/notification-preferences",
      {
        method: "GET",
        cache: "no-store",
      },
    );
  },

  updateNotificationPreferences(
    payload: UpdateNotificationPreferencesInput,
  ): Promise<NotificationPreferences> {
    return apiFetch<NotificationPreferences>(
      "/users/me/notification-preferences",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
  },

  async listNotifications(): Promise<NotificationLogItem[]> {
    const res = await apiFetch<
      { data: NotificationLogItem[] } | NotificationLogItem[]
    >("/users/me/notifications", {
      method: "GET",
      cache: "no-store",
    });
    return Array.isArray(res) ? res : (res?.data ?? []);
  },
};
