"use client";

import { BookingCheckoutFlow } from "@/features/booking/components/BookingCheckoutFlow";
import type { ParkingLotDetail, ParkingLotSummary } from "../types";

interface SelectedLotPanelProps {
  lot: ParkingLotSummary | null;
  detail: ParkingLotDetail | null;
  isLoadingDetail: boolean;
  detailError: string | null;
  activeTimeSlotId: string;
  onBackToList?: () => void;
}

export function SelectedLotPanel({
  lot,
  detail,
  isLoadingDetail,
  detailError,
  activeTimeSlotId,
  onBackToList,
}: SelectedLotPanelProps) {
  return (
    <BookingCheckoutFlow
      lot={lot}
      detail={detail}
      isLoadingDetail={isLoadingDetail}
      detailError={detailError}
      activeTimeSlotId={activeTimeSlotId}
      mode="panel"
      onBackToList={onBackToList}
    />
  );
}
