import { z } from "zod";
import type { VehicleType } from "@/lib/types";
import { THAI_PROVINCE_SET } from "./provinces";

const THAI_PLATE_REGEX = /^([1-9]?[ก-ฮ]{1,3})(\d{1,4})$/;

export interface NormalizedThaiPlate {
  display: string;
  compact: string;
}

/**
 * Normalizes a Thai personal vehicle plate into LPR-friendly standard format.
 * Examples:
 * - "กข-4829"      -> { display: "กข 4829", compact: "กข4829" }
 * - " 1กก   2345 " -> { display: "1กก 2345", compact: "1กก2345" }
 */
export function normalizeThaiPlate(raw: string): NormalizedThaiPlate | null {
  const cleaned = raw.trim().replace(/[\s\-·.]/g, "");
  const match = cleaned.match(THAI_PLATE_REGEX);
  if (!match) return null;
  const [, prefix, digits] = match;
  return {
    display: `${prefix} ${digits}`,
    compact: `${prefix}${digits}`,
  };
}

export const VehicleFormSchema = z.object({
  plateNumber: z
    .string()
    .trim()
    .min(1, "กรุณากรอกหมายเลขป้ายทะเบียนรถ")
    .refine((val) => normalizeThaiPlate(val) !== null, {
      message:
        "รูปแบบป้ายทะเบียนไม่ถูกต้อง (ตัวอย่างที่ถูกต้อง: กข 4829 หรือ 1กก 2345)",
    })
    .transform((val) => normalizeThaiPlate(val)!.display),
  province: z
    .string()
    .trim()
    .refine((val) => THAI_PROVINCE_SET.has(val), {
      message: "กรุณาเลือกจังหวัดบนป้ายทะเบียนให้ถูกต้อง",
    }),
  vehicleType: z.enum(["SEDAN", "SUV", "EV"]),
  modelColor: z
    .string()
    .trim()
    .max(80, "รุ่นรถ / สีต้องไม่เกิน 80 ตัวอักษร")
    .transform((val) => (val.length === 0 ? null : val)),
  isDefault: z.boolean().optional(),
});

export interface VehicleTypeOption {
  value: VehicleType;
  label: string;
  shortLabel: string;
}

export const VEHICLE_TYPE_OPTIONS: ReadonlyArray<VehicleTypeOption> = [
  { value: "SEDAN", label: "เก๋ง / Sedan", shortLabel: "เก๋ง / Sedan" },
  { value: "SUV", label: "SUV / กระบะ", shortLabel: "SUV / กระบะ" },
  { value: "EV", label: "รถไฟฟ้า EV", shortLabel: "รถไฟฟ้า EV" },
];

export function getVehicleTypeLabel(type: VehicleType): string {
  return (
    VEHICLE_TYPE_OPTIONS.find((item) => item.value === type)?.label ??
    "เก๋ง / Sedan"
  );
}
