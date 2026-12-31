"use client";

import { useId, useState, type FormEvent } from "react";
import { AlertCircle, Check, Loader2, Save, X } from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { UpdateVehicleInput, Vehicle, VehicleType } from "@/lib/types";
import { THAI_PROVINCES } from "../provinces";
import {
  VEHICLE_TYPE_OPTIONS,
  VehicleFormSchema,
  normalizeThaiPlate,
} from "../schemas";

interface EditVehicleFormProps {
  vehicle: Vehicle;
  onSave: (vehicleId: string, input: UpdateVehicleInput) => Promise<Vehicle>;
  onCancel: () => void;
}

export function EditVehicleForm({
  vehicle,
  onSave,
  onCancel,
}: EditVehicleFormProps) {
  const plateId = useId();
  const provinceId = useId();
  const modelId = useId();
  const defaultId = useId();

  const [plateNumber, setPlateNumber] = useState(vehicle.plateNumber);
  const [province, setProvince] = useState(vehicle.province);
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    vehicle.vehicleType,
  );
  const [modelColor, setModelColor] = useState(vehicle.modelColor ?? "");
  const [isDefault, setIsDefault] = useState(vehicle.isDefault);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedPreview = normalizeThaiPlate(plateNumber);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = VehicleFormSchema.safeParse({
      plateNumber,
      province,
      vehicleType,
      modelColor,
      isDefault,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "กรุณาตรวจสอบข้อมูลป้ายทะเบียนอีกครั้ง",
      );
      return;
    }

    setIsSaving(true);
    try {
      const payload: UpdateVehicleInput = {
        plateNumber: parsed.data.plateNumber,
        province: parsed.data.province,
        vehicleType: parsed.data.vehicleType,
        modelColor: parsed.data.modelColor,
      };
      if (!vehicle.isDefault && isDefault) {
        payload.isDefault = true;
      }
      await onSave(vehicle.id, payload);
      onCancel();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถบันทึกการแก้ไขได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-4"
      noValidate
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-[#0F294A]">แก้ไขข้อมูลรถ</p>
        {normalizedPreview ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>มาตรฐาน LPR: {normalizedPreview.display}</span>
          </span>
        ) : null}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor={plateId}
            className="block text-xs font-semibold text-[#0F294A]"
          >
            ป้ายทะเบียนรถ
          </label>
          <input
            id={plateId}
            type="text"
            value={plateNumber}
            onChange={(e) => {
              setPlateNumber(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="เช่น กข 4829"
            disabled={isSaving}
            className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
            required
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor={provinceId}
            className="block text-xs font-semibold text-[#0F294A]"
          >
            จังหวัดบนป้าย
          </label>
          <select
            id={provinceId}
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            disabled={isSaving}
            className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
          >
            {THAI_PROVINCES.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-[#0F294A]">
          ประเภทรถ
        </span>
        <div
          role="group"
          aria-label="เลือกประเภทรถ"
          className="grid grid-cols-3 gap-2"
        >
          {VEHICLE_TYPE_OPTIONS.map((opt) => {
            const active = vehicleType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                disabled={isSaving}
                onClick={() => setVehicleType(opt.value)}
                className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  active
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#94A3B8]"
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor={modelId}
          className="block text-xs font-semibold text-[#0F294A]"
        >
          รุ่นรถ / สี (ไม่บังคับ)
        </label>
        <input
          id={modelId}
          type="text"
          maxLength={80}
          value={modelColor}
          onChange={(e) => setModelColor(e.target.value)}
          placeholder="เช่น Honda Civic e:HEV • สีขาวมุก"
          disabled={isSaving}
          className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
        />
      </div>

      {!vehicle.isDefault ? (
        <label
          htmlFor={defaultId}
          className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#0F294A]"
        >
          <input
            id={defaultId}
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            disabled={isSaving}
            className="h-4 w-4 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
          <span>ตั้งเป็นรถคันหลักสำหรับการจองอัตโนมัติ</span>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:bg-[#93C5FD]"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>กำลังบันทึก...</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>บันทึกการแก้ไข</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#475569] hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ยกเลิก</span>
        </button>
      </div>
    </form>
  );
}
