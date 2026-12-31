"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useDiscoveryLots } from "../hooks/useDiscoveryLots";
import { InteractiveParkingMap } from "./InteractiveParkingMap";
import { ParkingLotList } from "./ParkingLotList";
import { SearchAndFilterBar } from "./SearchAndFilterBar";
import { SelectedLotPanel } from "./SelectedLotPanel";

export function DiscoveryWorkspace() {
  const router = useRouter();
  const discovery = useDiscoveryLots();
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  const handleDesktopSelectLot = (lotId: string) => {
    discovery.selectLot(lotId);
  };

  const handleMobileSelectLot = (lotId: string) => {
    discovery.selectLot(lotId);
    router.push(`/book/${encodeURIComponent(lotId)}`);
  };

  return (
    <div className="flex w-full min-w-0 max-w-full flex-1 flex-col overflow-x-hidden bg-[#F8FAFC] lg:h-[calc(100vh-72px)] lg:max-h-[calc(100vh-72px)] lg:flex-none lg:overflow-hidden">
      {/* Search & 5 Filter Chips Bar */}
      <SearchAndFilterBar
        searchInput={discovery.searchInput}
        filters={discovery.filters}
        hasActiveBooleanFilters={discovery.hasActiveBooleanFilters}
        totalResults={discovery.lots.length}
        onSearchInputChange={discovery.setSearchInput}
        onSubmitSearch={discovery.submitSearch}
        onToggleFilter={discovery.toggleBooleanFilter}
        onResetBooleanFilters={discovery.resetBooleanFilters}
        onSortChange={discovery.setSortBy}
        onTimeSlotChange={discovery.setTimeSlotId}
      />

      {/* Desktop 3-Column Workspace (1440px / >= lg) locked strictly to viewport height */}
      <div className="mx-auto hidden min-h-0 w-full max-w-[1440px] flex-1 overflow-hidden lg:flex">
        {/* Left Column (~390px): Parking Lot List */}
        <div className="h-full min-h-0 w-[390px] shrink-0 overflow-hidden border-r border-[#E2E8F0] xl:w-[404px]">
          <ParkingLotList
            lots={discovery.lots}
            selectedLotId={discovery.selectedLotId}
            searchQuery={discovery.filters.q}
            isLoading={discovery.isLoadingList}
            isRefreshing={discovery.isRefreshingList}
            error={discovery.listError}
            connectionState={discovery.connectionState}
            onSelectLot={handleDesktopSelectLot}
            onResetFilters={discovery.resetAllFilters}
            onRetry={discovery.retryList}
          />
        </div>

        {/* Center Column (Flexible): Interactive Silom–Sathorn Live Map */}
        <div className="h-full min-h-0 min-w-0 flex-1 overflow-hidden">
          <InteractiveParkingMap
            lots={discovery.lots}
            selectedLotId={discovery.selectedLotId}
            referenceCoords={discovery.referenceCoords}
            geoStatus={discovery.geoStatus}
            geoMessage={discovery.geoMessage}
            connectionState={discovery.connectionState}
            onSelectLot={handleDesktopSelectLot}
            onRequestGeolocation={discovery.requestGeolocation}
            onResetLocation={discovery.resetLocationToSilom}
          />
        </div>

        {/* Right Column (~390px): Selected Lot Detail & Quick Pre-Book Preview */}
        <div className="h-full min-h-0 w-[390px] shrink-0 overflow-hidden border-l border-[#E2E8F0] xl:w-[404px]">
          <SelectedLotPanel
            lot={discovery.selectedLot}
            detail={discovery.selectedLotDetail}
            isLoadingDetail={discovery.isLoadingDetail}
            detailError={discovery.detailError}
            activeTimeSlotId={discovery.filters.timeSlotId}
          />
        </div>
      </div>

      {/* Mobile & Tablet Layout (< lg): Top Interactive Map + Rounded White Bottom Sheet */}
      <div className="flex w-full min-w-0 max-w-full flex-1 flex-col overflow-x-hidden lg:hidden">
        <div
          className={`relative w-full min-w-0 max-w-full shrink-0 overflow-hidden transition-all duration-200 ${
            mobileSheetExpanded
              ? "h-[24vh] min-h-[180px]"
              : "h-[40vh] min-h-[260px] max-h-[360px]"
          }`}
        >
          <InteractiveParkingMap
            lots={discovery.lots}
            selectedLotId={discovery.selectedLotId}
            referenceCoords={discovery.referenceCoords}
            geoStatus={discovery.geoStatus}
            geoMessage={discovery.geoMessage}
            connectionState={discovery.connectionState}
            compact
            onSelectLot={handleMobileSelectLot}
            onRequestGeolocation={discovery.requestGeolocation}
            onResetLocation={discovery.resetLocationToSilom}
          />
        </div>

        {/* Rounded White Bottom Sheet */}
        <div className="relative z-10 -mt-4 flex w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-t-2xl border-t border-[#E2E8F0] bg-white shadow-[0_-8px_24px_rgba(15,41,74,0.10)]">
          {/* Interactive Sheet Handle */}
          <button
            type="button"
            onClick={() => setMobileSheetExpanded((prev) => !prev)}
            aria-expanded={mobileSheetExpanded}
            aria-label={
              mobileSheetExpanded
                ? "ย่อรายการลานจอดเพื่อดูแผนที่มากขึ้น"
                : "ขยายรายการลานจอด"
            }
            className="flex w-full shrink-0 flex-col items-center justify-center gap-0.5 bg-white pt-2 pb-1 text-[#94A3B8] hover:text-[#475569] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <span
              className="h-1 w-10 rounded-full bg-[#CBD5E1]"
              aria-hidden="true"
            />
            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium">
              {mobileSheetExpanded ? (
                <>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  <span>ดูแผนที่มากขึ้น</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                  <span>ขยายรายการ</span>
                </>
              )}
            </span>
          </button>

          <ParkingLotList
            lots={discovery.lots}
            selectedLotId={discovery.selectedLotId}
            searchQuery={discovery.filters.q}
            isLoading={discovery.isLoadingList}
            isRefreshing={discovery.isRefreshingList}
            error={discovery.listError}
            connectionState={discovery.connectionState}
            compactHeader
            onSelectLot={handleMobileSelectLot}
            onResetFilters={discovery.resetAllFilters}
            onRetry={discovery.retryList}
          />
        </div>
      </div>
    </div>
  );
}
