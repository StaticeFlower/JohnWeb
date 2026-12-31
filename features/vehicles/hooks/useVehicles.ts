"use client";

import { useContext } from "react";
import {
  VehiclesContext,
  type VehiclesContextValue,
} from "../context/VehiclesContext";

export function useVehicles(): VehiclesContextValue {
  const ctx = useContext(VehiclesContext);
  if (!ctx) {
    throw new Error("useVehicles must be used within a VehiclesProvider");
  }
  return ctx;
}
