"use client";

import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CarFront,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Star,
  Trash2,
  Zap,
} from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { UpdateVehicleInput, Vehicle } from "@/lib/types";
import { getVehicleTypeLabel } from "../schemas";
import { EditVehicleForm } from "./EditVehicleForm";
import { ThaiLicensePlateVisual } from "./ThaiLicensePlateVisual";

interface ThaiLicensePlateCardProps {
  vehicle: Vehicle;
  onSetDefault: (vehicleId: string) => Promise<Vehicle>;
  onUpdate: (vehicleId: string, input: UpdateVehicleInput) => Promise<Vehicle>;
  onRemove: (vehicleId: string) => Promise<void>;
}

export function ThaiLicensePlateCard({
  vehicle,
  onSetDefault,
  onUpdate,
  onRemove,
}: ThaiLicensePlateCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isSettingDefault, setIsSettingDefault] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSetDefault = async () => {
    setActionError(null);
    setIsSettingDefault(true);
    try {
      await onSetDefault(vehicle.id);
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถตั้งเป็นรถคันหลักได้ กรุณาลองใหม่",
      );
    } finally {
      setIsSettingDefault(false);
    }
  };

  const handleConfirmDelete = async () => {
    setActionError(null);
    setIsDeleting(true);
    try {
      await onRemove(vehicle.id);
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถลบป้ายทะเบียนนี้ได้ กรุณาลองใหม่",
      );
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  };

  const TypeIcon = vehicle.vehicleType === "EV" ? Zap : CarFront;

  return (
    <article
      aria-label={`ป้ายทะเบียน ${vehicle.plateNumber} ${vehicle.province}`}
      className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-xs transition-colors ${
        vehicle.isDefault
          ? "border-[#93C5FD] ring-1 ring-[#DBEAFE]"
          : "border-[#E2E8F0]"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center min-w-0">
          <div className="self-start">
            <ThaiLicensePlateVisual
              plateNumber={vehicle.plateNumber}
              province={vehicle.province}
            />
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {vehicle.isDefault ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
                  <Star
                    className="h-3 w-3 fill-[#1D4ED8] text-[#1D4ED8]"
                    aria-hidden="true"
                  />
                  <span>รถคันหลัก (Default)</span>
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
                  รถสำรอง
                </span>
              )}

              {vehicle.lprVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#059669] ring-1 ring-[#A7F3D0]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>ยืนยันกล้อง LPR แล้ว</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#475569] ring-1 ring-[#E2E8F0]">
                  <Camera className="h-3 w-3 text-[#1D4ED8]" aria-hidden="true" />
                  <span>พร้อมซิงก์ LPR</span>
                </span>
              )}
            </div>

            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-[#0F294A]">
                <TypeIcon
                  className="h-4 w-4 shrink-0 text-[#1D4ED8]"
                  aria-hidden="true"
                />
                <span>{getVehicleTypeLabel(vehicle.vehicleType)}</span>
              </p>
              <p className="truncate text-sm text-[#475569]">
                {vehicle.modelColor?.trim() || "ไม่ได้ระบุรุ่นรถ / สี"}
              </p>
              {vehicle.lastUsedLotName ? (
                <p className="flex items-center gap-1 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    ใช้งานล่าสุดที่ {vehicle.lastUsedLotName}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{actionError}</span>
        </div>
      ) : null}

      {isEditing ? (
        <div className="mt-4">
          <EditVehicleForm
            vehicle={vehicle}
            onSave={onUpdate}
            onCancel={() => setIsEditing(false)}
          />
        </div>
      ) : isConfirmingDelete ? (
        <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold text-[#991B1B]">
            ยืนยันลบป้ายทะเบียน {vehicle.plateNumber} ({vehicle.province})?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] disabled:opacity-60"
            >
              {isDeleting ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isDeleting ? "กำลังลบ..." : "ยืนยันลบ"}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsConfirmingDelete(false)}
              disabled={isDeleting}
              className="inline-flex h-8 items-center rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC]"
            >
              ยกเลิก
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-3.5">
          <span className="text-[11px] font-mono text-[#64748B]">
            LPR OCR: {vehicle.plateCompact}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {!vehicle.isDefault ? (
              <button
                type="button"
                onClick={handleSetDefault}
                disabled={isSettingDefault}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:opacity-60"
              >
                {isSettingDefault ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>ตั้งเป็นคันหลัก</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setIsEditing(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F294A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>แก้ไข</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setIsConfirmingDelete(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ลบ</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
