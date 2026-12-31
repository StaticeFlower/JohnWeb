"use client";

import { useId, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
} from "lucide-react";
import { ApiClientError } from "@/lib/api-client";
import type { CreateVehicleInput, Vehicle, VehicleType } from "@/lib/types";
import { DEFAULT_THAI_PROVINCE, THAI_PROVINCES } from "../provinces";
import {
  VEHICLE_TYPE_OPTIONS,
  VehicleFormSchema,
  normalizeThaiPlate,
} from "../schemas";
import { ThaiLicensePlateVisual } from "./ThaiLicensePlateVisual";

interface AddVehicleFormProps {
  currentCount: number;
  maxVehicles: number;
  onAddVehicle: (input: CreateVehicleInput) => Promise<Vehicle>;
}

export function AddVehicleForm({
  currentCount,
  maxVehicles,
  onAddVehicle,
}: AddVehicleFormProps) {
  const plateId = useId();
  const provinceId = useId();
  const modelId = useId();
  const defaultCheckboxId = useId();

  const [plateNumber, setPlateNumber] = useState("");
  const [province, setProvince] = useState<string>(DEFAULT_THAI_PROVINCE);
  const [vehicleType, setVehicleType] = useState<VehicleType>("SEDAN");
  const [modelColor, setModelColor] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isLimitReached = currentCount >= maxVehicles;
  const isFirstCar = currentCount === 0;
  const normalized = normalizeThaiPlate(plateNumber);
  const previewPlate = normalized?.display ?? (plateNumber.trim() || "กข 4829");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isLimitReached || isSubmitting) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = VehicleFormSchema.safeParse({
      plateNumber,
      province,
      vehicleType,
      modelColor,
      isDefault: isFirstCar ? true : isDefault,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          "กรุณาตรวจสอบรูปแบบป้ายทะเบียนและจังหวัดให้ถูกต้อง",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await onAddVehicle({
        plateNumber: parsed.data.plateNumber,
        province: parsed.data.province,
        vehicleType: parsed.data.vehicleType,
        modelColor: parsed.data.modelColor,
        isDefault: isFirstCar ? true : isDefault,
      });
      setPlateNumber("");
      setProvince(DEFAULT_THAI_PROVINCE);
      setVehicleType("SEDAN");
      setModelColor("");
      setIsDefault(false);
      setSuccessMessage(
        `เพิ่มป้ายทะเบียน ${created.plateNumber} (${created.province}) เรียบร้อยแล้ว`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof ApiClientError
          ? error.message
          : "ไม่สามารถเพิ่มป้ายทะเบียนได้ กรุณาลองใหม่อีกครั้ง",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="add-vehicle-heading"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </div>
          <h2
            id="add-vehicle-heading"
            className="text-base font-bold text-[#0F294A]"
          >
            เพิ่มป้ายทะเบียนรถใหม่
          </h2>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
            isLimitReached
              ? "bg-[#FFFBEB] text-[#D97706] ring-1 ring-[#FDE68A]"
              : "bg-[#F1F5F9] text-[#475569]"
          }`}
        >
          {currentCount}/{maxVehicles} คัน
        </span>
      </div>

      {/* Live Thai License Plate Preview */}
      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-4">
        <ThaiLicensePlateVisual
          plateNumber={previewPlate}
          province={province}
          size="md"
          muted={plateNumber.trim().length === 0}
        />
        <div className="mt-2.5 text-center text-xs">
          {normalized ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-semibold text-[#059669]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>รูปแบบมาตรฐาน LPR: {normalized.display}</span>
            </span>
          ) : plateNumber.trim().length > 0 ? (
            <span className="font-medium text-[#D97706]">
              ตัวอย่างรูปแบบที่ถูกต้อง: กข 4829 หรือ 1กก 2345
            </span>
          ) : (
            <span className="text-[#64748B]">
              ตัวอย่างป้ายทะเบียนที่จะส่งซิงก์เข้ากล้อง LPR
            </span>
          )}
        </div>
      </div>

      {isLimitReached ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3 text-xs font-medium text-[#92400E]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
            aria-hidden="true"
          />
          <span>
            คุณบันทึกป้ายทะเบียนครบโควตาสูงสุด {maxVehicles}/{maxVehicles} คันแล้ว
            กรุณาลบรถที่ไม่ได้ใช้งานออกก่อนเพิ่มคันใหม่
          </span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-3 text-xs font-medium text-[#065F46]"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor={plateId}
            className="block text-sm font-semibold text-[#0F294A]"
          >
            หมายเลขป้ายทะเบียนรถ <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id={plateId}
            name="plateNumber"
            type="text"
            value={plateNumber}
            onChange={(e) => {
              setPlateNumber(e.target.value);
              if (errorMessage) setErrorMessage(null);
              if (successMessage) setSuccessMessage(null);
            }}
            placeholder="เช่น กข-4829 หรือ 1กก 2345"
            disabled={isLimitReached || isSubmitting}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60"
            required
          />
          <p className="text-[11px] text-[#64748B]">
            พิมพ์ติดกันหรือมีขีดก็ได้ เช่น &ldquo;กข-4829&rdquo; ระบบจัดเป็น
            &ldquo;กข 4829&rdquo; อัตโนมัติ
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={provinceId}
            className="block text-sm font-semibold text-[#0F294A]"
          >
            จังหวัดบนป้ายทะเบียน <span className="text-[#DC2626]">*</span>
          </label>
          <select
            id={provinceId}
            name="province"
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            disabled={isLimitReached || isSubmitting}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60"
          >
            {THAI_PROVINCES.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <span className="block text-sm font-semibold text-[#0F294A]">
            ประเภทรถ
          </span>
          <div
            role="group"
            aria-label="เลือกประเภทรถ"
            className="grid grid-cols-3 gap-2"
          >
            {VEHICLE_TYPE_OPTIONS.map((option) => {
              const active = vehicleType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  disabled={isLimitReached || isSubmitting}
                  onClick={() => setVehicleType(option.value)}
                  className={`rounded-xl border px-2 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#0F294A]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={modelId}
            className="block text-sm font-semibold text-[#0F294A]"
          >
            รุ่นรถ / สี (ไม่บังคับ)
          </label>
          <input
            id={modelId}
            name="modelColor"
            type="text"
            maxLength={80}
            value={modelColor}
            onChange={(e) => setModelColor(e.target.value)}
            placeholder="เช่น Honda Civic e:HEV • สีขาวมุก"
            disabled={isLimitReached || isSubmitting}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:cursor-not-allowed disabled:bg-[#F8FAFC] disabled:opacity-60"
          />
        </div>

        <label
          htmlFor={defaultCheckboxId}
          className={`flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs ${
            isLimitReached ? "cursor-not-allowed opacity-60" : "cursor-pointer"
          }`}
        >
          <input
            id={defaultCheckboxId}
            type="checkbox"
            checked={isFirstCar ? true : isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            disabled={isLimitReached || isSubmitting || isFirstCar}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
          <span className="space-y-0.5">
            <span className="block font-semibold text-[#0F294A]">
              ตั้งเป็นรถคันหลักสำหรับการจองอัตโนมัติ
            </span>
            <span className="block text-[#64748B]">
              {isFirstCar
                ? "รถคันแรกของบัญชีจะถูกตั้งเป็นคันหลักอัตโนมัติ"
                : "แสดงบนแถบเมนูและเลือกใช้งานทันทีในหน้าจองล่วงหน้า"}
            </span>
          </span>
        </label>

        <button
          type="submit"
          disabled={
            isLimitReached || isSubmitting || plateNumber.trim().length === 0
          }
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#93C5FD]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>กำลังบันทึกป้ายทะเบียน...</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>บันทึกป้ายทะเบียนรถ</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
