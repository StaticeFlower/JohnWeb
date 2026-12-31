"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiClientError, vehiclesApi } from "@/lib/api-client";
import type {
  CreateVehicleInput,
  UpdateVehicleInput,
  Vehicle,
} from "@/lib/types";
import { useSession } from "@/features/auth/hooks/useSession";

const DEFAULT_MAX_VEHICLES = 5;

function sortVehicles(list: Vehicle[]): Vehicle[] {
  return [...list].sort((a, b) => {
    if (a.isDefault !== b.isDefault) {
      return a.isDefault ? -1 : 1;
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export interface VehiclesContextValue {
  vehicles: Vehicle[];
  defaultVehicle: Vehicle | null;
  maxVehicles: number;
  isLoading: boolean;
  error: string | null;
  refreshVehicles: () => Promise<void>;
  addVehicle: (input: CreateVehicleInput) => Promise<Vehicle>;
  updateVehicle: (
    vehicleId: string,
    input: UpdateVehicleInput,
  ) => Promise<Vehicle>;
  setDefaultVehicle: (vehicleId: string) => Promise<Vehicle>;
  removeVehicle: (vehicleId: string) => Promise<void>;
}

export const VehiclesContext = createContext<VehiclesContextValue | null>(null);

interface LoadedState {
  userId: string | null;
  vehicles: Vehicle[];
  maxVehicles: number;
  error: string | null;
}

export function VehiclesProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isSessionLoading } = useSession();
  const userId = user?.id ?? null;

  const [loaded, setLoaded] = useState<LoadedState>({
    userId: null,
    vehicles: [],
    maxVehicles: DEFAULT_MAX_VEHICLES,
    error: null,
  });

  useEffect(() => {
    if (!userId) return;
    let active = true;

    vehiclesApi
      .list()
      .then((res) => {
        if (!active) return;
        setLoaded({
          userId,
          vehicles: sortVehicles(res.data),
          maxVehicles: res.maxVehicles ?? DEFAULT_MAX_VEHICLES,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          setLoaded({
            userId,
            vehicles: [],
            maxVehicles: DEFAULT_MAX_VEHICLES,
            error: null,
          });
          return;
        }
        setLoaded({
          userId,
          vehicles: [],
          maxVehicles: DEFAULT_MAX_VEHICLES,
          error:
            err instanceof ApiClientError
              ? err.message
              : "ไม่สามารถโหลดรายการรถได้ กรุณาลองใหม่อีกครั้ง",
        });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const refreshVehicles = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await vehiclesApi.list();
      setLoaded({
        userId,
        vehicles: sortVehicles(res.data),
        maxVehicles: res.maxVehicles ?? DEFAULT_MAX_VEHICLES,
        error: null,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setLoaded({
          userId,
          vehicles: [],
          maxVehicles: DEFAULT_MAX_VEHICLES,
          error: null,
        });
        return;
      }
      setLoaded((prev) => ({
        ...prev,
        userId,
        error:
          err instanceof ApiClientError
            ? err.message
            : "ไม่สามารถโหลดรายการรถได้ กรุณาลองใหม่อีกครั้ง",
      }));
    }
  }, [userId]);

  const addVehicle = useCallback(
    async (input: CreateVehicleInput): Promise<Vehicle> => {
      const created = await vehiclesApi.create(input);
      setLoaded((prev) => {
        const current = prev.userId === userId ? prev.vehicles : [];
        const base = created.isDefault
          ? current.map((item) => ({ ...item, isDefault: false }))
          : current;
        return {
          userId,
          vehicles: sortVehicles([...base, created]),
          maxVehicles: prev.maxVehicles,
          error: null,
        };
      });
      return created;
    },
    [userId],
  );

  const updateVehicle = useCallback(
    async (vehicleId: string, input: UpdateVehicleInput): Promise<Vehicle> => {
      const updated = await vehiclesApi.update(vehicleId, input);
      setLoaded((prev) => {
        const current = prev.userId === userId ? prev.vehicles : [];
        const nextList = current.map((item) => {
          if (item.id === updated.id) return updated;
          if (updated.isDefault && item.isDefault) {
            return { ...item, isDefault: false };
          }
          return item;
        });
        return {
          userId,
          vehicles: sortVehicles(nextList),
          maxVehicles: prev.maxVehicles,
          error: null,
        };
      });
      return updated;
    },
    [userId],
  );

  const setDefaultVehicle = useCallback(
    async (vehicleId: string): Promise<Vehicle> => {
      return updateVehicle(vehicleId, { isDefault: true });
    },
    [updateVehicle],
  );

  const removeVehicle = useCallback(
    async (vehicleId: string): Promise<void> => {
      await vehiclesApi.remove(vehicleId);
      // Optimistically update & auto-promote earliest remaining car if needed, then reconcile with server
      setLoaded((prev) => {
        const current = prev.userId === userId ? prev.vehicles : [];
        const removed = current.find((v) => v.id === vehicleId);
        const remaining = current.filter((v) => v.id !== vehicleId);
        if (
          removed?.isDefault &&
          remaining.length > 0 &&
          !remaining.some((v) => v.isDefault)
        ) {
          const sortedByCreated = [...remaining].sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
          );
          const promotedId = sortedByCreated[0]?.id;
          const promoted = remaining.map((v) =>
            v.id === promotedId ? { ...v, isDefault: true } : v,
          );
          return {
            userId,
            vehicles: sortVehicles(promoted),
            maxVehicles: prev.maxVehicles,
            error: null,
          };
        }
        return {
          userId,
          vehicles: sortVehicles(remaining),
          maxVehicles: prev.maxVehicles,
          error: null,
        };
      });
      await refreshVehicles();
    },
    [userId, refreshVehicles],
  );

  const vehicles = useMemo(
    () => (userId && loaded.userId === userId ? loaded.vehicles : []),
    [userId, loaded.userId, loaded.vehicles],
  );

  const defaultVehicle = useMemo(
    () => vehicles.find((v) => v.isDefault) ?? vehicles[0] ?? null,
    [vehicles],
  );

  const isLoading = isSessionLoading || (Boolean(userId) && loaded.userId !== userId);
  const error = userId && loaded.userId === userId ? loaded.error : null;

  const value = useMemo<VehiclesContextValue>(
    () => ({
      vehicles,
      defaultVehicle,
      maxVehicles: loaded.maxVehicles,
      isLoading,
      error,
      refreshVehicles,
      addVehicle,
      updateVehicle,
      setDefaultVehicle,
      removeVehicle,
    }),
    [
      vehicles,
      defaultVehicle,
      loaded.maxVehicles,
      isLoading,
      error,
      refreshVehicles,
      addVehicle,
      updateVehicle,
      setDefaultVehicle,
      removeVehicle,
    ],
  );

  return (
    <VehiclesContext.Provider value={value}>
      {children}
    </VehiclesContext.Provider>
  );
}
