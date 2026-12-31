"use client";

import { useId, useMemo, useRef, useState } from "react";
import {
  LocateFixed,
  Minus,
  Plus,
  Radio,
  RotateCcw,
} from "lucide-react";
import {
  formatBaht,
  getMinPackagePrice,
  getStatusPresentation,
} from "../formatters";
import {
  BTS_SILOM_TRACK,
  buildSvgPath,
  buildSvgPolygon,
  clampProjectedPoint,
  computeSeparatedPinPositions,
  LUMPHINI_LAKE_POLYGON,
  LUMPHINI_PARK_POLYGON,
  MAP_VIEWBOX,
  projectLatLng,
  SATHORN_CANAL_PATH,
  SILOM_SATHORN_ROADS,
  TRANSIT_STATIONS,
} from "../map-projection";
import type { GeoStatus } from "../hooks/useDiscoveryLots";
import type {
  Coordinates,
  LiveConnectionState,
  ParkingLotSummary,
} from "../types";

interface InteractiveParkingMapProps {
  lots: ParkingLotSummary[];
  selectedLotId: string | null;
  referenceCoords: Coordinates;
  geoStatus: GeoStatus;
  geoMessage: string | null;
  connectionState: LiveConnectionState;
  compact?: boolean;
  onSelectLot: (lotId: string) => void;
  onRequestGeolocation: () => void;
  onResetLocation: () => void;
}

const MIN_ZOOM = 0.9;
const MAX_ZOOM = 2.1;
const ZOOM_STEP = 0.25;

const LUMPHINI_LABEL_COORD = { lat: 13.7322, lng: 100.5416 };

function toPercentPos(x: number, y: number): { left: string; top: string } {
  return {
    left: `${(x / MAP_VIEWBOX.width) * 100}%`,
    top: `${(y / MAP_VIEWBOX.height) * 100}%`,
  };
}

export function InteractiveParkingMap({
  lots,
  selectedLotId,
  referenceCoords,
  geoStatus,
  geoMessage,
  connectionState,
  compact = false,
  onSelectLot,
  onRequestGeolocation,
  onResetLocation,
}: InteractiveParkingMapProps) {
  const gridPatternId = useId();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    panX: number;
    panY: number;
  } | null>(null);

  const clampPan = (nextX: number, nextY: number, activeZoom: number) => {
    const maxOffset = Math.max(80, (activeZoom - 0.75) * 260);
    return {
      x: Math.min(maxOffset, Math.max(-maxOffset, nextX)),
      y: Math.min(maxOffset, Math.max(-maxOffset, nextY)),
    };
  };

  const handleZoomIn = () => {
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2)));
      setPan((curr) => clampPan(curr.x, curr.y, next));
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)));
      setPan((curr) => clampPan(curr.x, curr.y, next));
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onResetLocation();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = event.clientX - origin.pointerX;
    const dy = event.clientY - origin.pointerY;
    setPan(clampPan(origin.panX + dx, origin.panY + dy, zoom));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
    dragOriginRef.current = null;
    setIsDragging(false);
  };

  const pinPositions = useMemo(
    () => computeSeparatedPinPositions(lots, zoom),
    [lots, zoom],
  );

  const userPoint = useMemo(
    () =>
      clampProjectedPoint(
        projectLatLng(referenceCoords.lat, referenceCoords.lng),
      ),
    [referenceCoords],
  );

  const lumphiniLabelPos = useMemo(
    () => projectLatLng(LUMPHINI_LABEL_COORD.lat, LUMPHINI_LABEL_COORD.lng),
    [],
  );

  const lumphiniPath = useMemo(
    () => buildSvgPolygon(LUMPHINI_PARK_POLYGON),
    [],
  );
  const lakePath = useMemo(() => buildSvgPolygon(LUMPHINI_LAKE_POLYGON), []);
  const canalPath = useMemo(() => buildSvgPath(SATHORN_CANAL_PATH), []);
  const btsPath = useMemo(() => buildSvgPath(BTS_SILOM_TRACK), []);

  const roadPaths = useMemo(
    () =>
      SILOM_SATHORN_ROADS.map((road) => ({
        ...road,
        d: buildSvgPath(road.coords),
        labelPos: road.labelCoord
          ? projectLatLng(road.labelCoord[0], road.labelCoord[1])
          : null,
      })),
    [],
  );

  const projectedStations = useMemo(
    () =>
      TRANSIT_STATIONS.map((station) => ({
        ...station,
        pos: projectLatLng(station.lat, station.lng),
      })),
    [],
  );

  const livePillText =
    connectionState === "polling"
      ? "ดึงจำนวนที่ว่างสดจากกล้อง LPR เดิม • ซิงก์อัตโนมัติทุก 5 วิ"
      : "ดึงจำนวนที่ว่างสดจากกล้อง LPR เดิมของลาน • อัปเดตทุก 5 วิ";

  return (
    <div
      role="region"
      aria-label="แผนที่ลานจอดรถย่านสีลม–สาทรแบบเรียลไทม์"
      className="relative h-full w-full overflow-hidden bg-[#EAF1F8] select-none"
    >
      {/* Interactive Pan/Zoom Map Surface */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative h-full w-full touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          className="absolute inset-0 transition-transform duration-150 ease-out will-change-transform"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "center center",
          }}
        >
          {/* Architectural Vector Geometry Layer (roads, blocks, park, canal, rail — zero stretched text) */}
          <svg
            viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
            preserveAspectRatio="none"
            className="h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={gridPatternId}
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="#DDE6F0"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Base Urban Canvas */}
            <rect
              x="0"
              y="0"
              width={MAP_VIEWBOX.width}
              height={MAP_VIEWBOX.height}
              fill="#EDF2F7"
            />
            <rect
              x="0"
              y="0"
              width={MAP_VIEWBOX.width}
              height={MAP_VIEWBOX.height}
              fill={`url(#${gridPatternId})`}
            />

            {/* Subtle Urban Building Blocks */}
            <g fill="#E2E8F0" opacity="0.65">
              <rect
                x="465"
                y="195"
                width="76"
                height="44"
                rx="6"
                transform="rotate(-25 465 195)"
              />
              <rect
                x="520"
                y="295"
                width="84"
                height="50"
                rx="6"
                transform="rotate(-25 520 295)"
              />
              <rect
                x="330"
                y="340"
                width="66"
                height="44"
                rx="6"
                transform="rotate(-25 330 340)"
              />
              <rect
                x="435"
                y="425"
                width="74"
                height="48"
                rx="6"
                transform="rotate(-24 435 425)"
              />
              <rect
                x="240"
                y="445"
                width="70"
                height="42"
                rx="6"
                transform="rotate(-24 240 445)"
              />
              <rect
                x="615"
                y="355"
                width="82"
                height="54"
                rx="6"
                transform="rotate(-25 615 355)"
              />
              <rect
                x="340"
                y="110"
                width="74"
                height="46"
                rx="6"
                transform="rotate(26 340 110)"
              />
            </g>

            {/* Lumphini Park & Lake */}
            <path
              d={lumphiniPath}
              fill="#D1FAE5"
              stroke="#A7F3D0"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={lakePath}
              fill="#BAE6FD"
              stroke="#7DD3FC"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />

            {/* Road Casings */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {roadPaths.map((road) => (
                <path
                  key={`${road.id}-casing`}
                  d={road.d}
                  stroke="#CBD5E1"
                  strokeWidth={
                    road.tier === "arterial"
                      ? 14
                      : road.tier === "secondary"
                        ? 10
                        : 6
                  }
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            {/* Road Surfaces */}
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {roadPaths.map((road) => (
                <path
                  key={`${road.id}-surface`}
                  d={road.d}
                  stroke="#FFFFFF"
                  strokeWidth={
                    road.tier === "arterial"
                      ? 10
                      : road.tier === "secondary"
                        ? 7
                        : 4
                  }
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>

            {/* Sathorn Canal Median */}
            <path
              d={canalPath}
              fill="none"
              stroke="#93C5FD"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />

            {/* BTS Elevated Rail Track */}
            <path
              d={btsPath}
              fill="none"
              stroke="#047857"
              strokeWidth="2.5"
              strokeDasharray="6 5"
              strokeLinecap="round"
              opacity="0.7"
              vectorEffect="non-scaling-stroke"
            />

            {/* Subtle Pin Anchor Connectors when Clustered Pins Are Separated */}
            <g>
              {lots.map((lot) => {
                const pos = pinPositions.get(lot.id);
                if (!pos) return null;
                const dist = Math.hypot(
                  pos.display.x - pos.anchor.x,
                  pos.display.y - pos.anchor.y,
                );
                if (dist < 10) return null;
                return (
                  <path
                    key={`${lot.id}-connector`}
                    d={`M ${pos.anchor.x} ${pos.anchor.y} L ${pos.display.x} ${pos.display.y}`}
                    stroke="#64748B"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.7"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </g>
          </svg>

          {/* Crisp Undistorted HTML Landmark, Road & Transit Overlays */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
          >
            {/* Lumphini Park Label */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
              style={toPercentPos(lumphiniLabelPos.x, lumphiniLabelPos.y)}
            >
              <span className="block whitespace-nowrap text-xs font-bold text-[#047857] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                สวนลุมพินี
              </span>
              {!compact ? (
                <span className="block whitespace-nowrap text-[10px] font-medium text-[#059669]">
                  Lumphini Park
                </span>
              ) : null}
            </div>

            {/* Road Name Badges */}
            {roadPaths.map((road) =>
              road.label && road.labelPos ? (
                <span
                  key={`${road.id}-label`}
                  style={toPercentPos(road.labelPos.x, road.labelPos.y)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-semibold text-[#334155] shadow-2xs ring-1 ring-[#E2E8F0]"
                >
                  {road.label}
                </span>
              ) : null,
            )}

            {/* Transit Station Dots & Pills */}
            {projectedStations.map((station) => {
              const isBts = station.system === "BTS";
              return (
                <div
                  key={station.id}
                  style={toPercentPos(station.pos.x, station.pos.y)}
                  className="absolute flex -translate-y-1/2 items-center gap-1"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 -translate-x-1/2 rounded-full border-2 border-white shadow-xs ${
                      isBts ? "bg-[#059669]" : "bg-[#1D4ED8]"
                    }`}
                  />
                  <span
                    className={`-ml-1 whitespace-nowrap rounded-full border bg-white/95 px-2 py-0.5 text-[10px] font-bold shadow-2xs ${
                      isBts
                        ? "border-[#A7F3D0] text-[#065F46]"
                        : "border-[#BFDBFE] text-[#1E3A8A]"
                    }`}
                  >
                    {station.name}
                  </span>
                </div>
              );
            })}

            {/* Pin Anchor Dots for Separated Clustered Lots */}
            {lots.map((lot) => {
              const pos = pinPositions.get(lot.id);
              if (!pos) return null;
              const dist = Math.hypot(
                pos.display.x - pos.anchor.x,
                pos.display.y - pos.anchor.y,
              );
              if (dist < 10) return null;
              return (
                <span
                  key={`${lot.id}-dot`}
                  style={toPercentPos(pos.anchor.x, pos.anchor.y)}
                  className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#0F294A]"
                />
              );
            })}
          </div>

          {/* User GPS Marker */}
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={toPercentPos(userPoint.x, userPoint.y)}
            aria-label="ตำแหน่งอ้างอิงของคุณ"
          >
            <span className="absolute -inset-3 animate-ping rounded-full bg-[#1D4ED8]/25" />
            <span className="relative block h-4 w-4 rounded-full border-2 border-white bg-[#1D4ED8] shadow-md" />
          </div>

          {/* Clickable Live Parking Lot Pins (2-Way Synced with List) */}
          {lots.map((lot) => {
            const pos = pinPositions.get(lot.id);
            if (!pos) return null;

            const isSelected = lot.id === selectedLotId;
            const statusUI = getStatusPresentation(
              lot.availabilityStatus,
              lot.availableSlots,
              lot.totalSlots,
            );
            const minPrice = getMinPackagePrice(lot);

            return (
              <div
                key={lot.id}
                className={`absolute -translate-x-1/2 -translate-y-full transition-all duration-150 ${
                  isSelected ? "z-30" : "z-20 hover:z-30"
                }`}
                style={toPercentPos(pos.display.x, pos.display.y)}
              >
                <button
                  type="button"
                  onClick={() => onSelectLot(lot.id)}
                  aria-pressed={isSelected}
                  aria-label={`${lot.name} เริ่มต้น ${minPrice} บาท สถานะ ${statusUI.statusNameTh} ว่าง ${lot.availableSlots} จาก ${lot.totalSlots} ช่อง`}
                  className={`group relative flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-2.5 py-1 text-xs font-bold tabular-nums shadow-md transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 ${
                    isSelected
                      ? "scale-105 border-[#1D4ED8] bg-[#0F294A] text-white shadow-lg"
                      : `${statusUI.pinBgClass} ${statusUI.pinTextClass} ${statusUI.pinBorderClass} hover:scale-105`
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${statusUI.dotColorClass} ${
                      isSelected ? "ring-2 ring-white/50" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>{formatBaht(minPrice)}</span>
                  <span
                    className={isSelected ? "text-white/50" : "text-[#94A3B8]"}
                    aria-hidden="true"
                  >
                    •
                  </span>
                  <span
                    className={
                      isSelected
                        ? "text-[#93C5FD]"
                        : lot.availabilityStatus === "FULL"
                          ? "text-[#DC2626]"
                          : lot.availabilityStatus === "LIMITED"
                            ? "text-[#B45309]"
                            : "text-[#059669]"
                    }
                  >
                    {statusUI.pinShortText}
                  </span>

                  {/* Pointer Tail */}
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 ${
                      isSelected
                        ? "border-[#1D4ED8] bg-[#0F294A]"
                        : `${statusUI.pinBgClass} ${statusUI.pinBorderClass}`
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Top Live Status Pill */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-40 flex flex-col items-center gap-1.5">
        <div className="pointer-events-auto inline-flex max-w-full items-center gap-2 rounded-full border border-[#E2E8F0] bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[#0F294A] shadow-sm backdrop-blur-sm">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
          </span>
          <Radio
            className="hidden h-3.5 w-3.5 shrink-0 text-[#1D4ED8] sm:block"
            aria-hidden="true"
          />
          <span className="truncate">
            {compact
              ? "จำนวนที่ว่างสดจากกล้อง LPR • อัปเดตทุก 5 วิ"
              : livePillText}
          </span>
        </div>

        {geoMessage ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto max-w-full truncate rounded-full border border-[#BFDBFE] bg-[#EFF6FF]/95 px-3 py-1 text-[11px] font-medium text-[#1E3A8A] shadow-xs"
          >
            {geoMessage}
          </div>
        ) : null}
      </div>

      {/* Right-Side Map Zoom & GPS Controls */}
      <div className="absolute right-3 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white/95 shadow-sm backdrop-blur-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="ซูมเข้าแผนที่"
            className="flex h-9 w-9 items-center justify-center text-[#0F294A] transition-colors hover:bg-[#F1F5F9] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="h-px bg-[#E2E8F0]" />
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="ซูมออกแผนที่"
            className="flex h-9 w-9 items-center justify-center text-[#0F294A] transition-colors hover:bg-[#F1F5F9] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onRequestGeolocation}
          aria-label="ใช้ตำแหน่ง GPS ปัจจุบัน"
          title="ใช้ตำแหน่ง GPS ปัจจุบัน"
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
            geoStatus === "gps"
              ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
              : "border-[#CBD5E1] bg-white/95 text-[#0F294A] hover:bg-[#F1F5F9]"
          }`}
        >
          <LocateFixed
            className={`h-4 w-4 ${geoStatus === "locating" ? "animate-pulse" : ""}`}
            aria-hidden="true"
          />
        </button>

        {zoom !== 1 || pan.x !== 0 || pan.y !== 0 ? (
          <button
            type="button"
            onClick={handleResetView}
            aria-label="กลับมุมมองเริ่มต้นย่านสีลม–สาทร"
            title="กลับมุมมองเริ่มต้นย่านสีลม–สาทร"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white/95 text-[#475569] shadow-sm backdrop-blur-sm hover:bg-[#F1F5F9] hover:text-[#0F294A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Bottom-Left Color-Coded Status Legend */}
      <div
        className={`absolute left-3 z-40 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#334155] shadow-sm backdrop-blur-sm ${
          compact ? "bottom-6" : "bottom-3"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full bg-[#10B981]"
            aria-hidden="true"
          />
          <span>ว่างพร้อมจอด</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full bg-[#D97706]"
            aria-hidden="true"
          />
          <span>ใกล้เต็ม</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full bg-[#DC2626]"
            aria-hidden="true"
          />
          <span>เต็ม</span>
        </span>
      </div>
    </div>
  );
}
