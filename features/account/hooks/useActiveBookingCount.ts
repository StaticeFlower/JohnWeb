"use client";

import { useEffect, useState } from "react";
import { bookingsApi } from "@/lib/api-client";
import { useSession } from "@/features/auth/hooks/useSession";

interface CountState {
  userId: string | null;
  count: number;
}

/**
 * Tracks the signed-in user's active bookings count for TopNav & MobileBottomNav badges.
 * Refreshes whenever the route changes, window regains focus, or a `jh:bookings-changed` event fires.
 */
export function useActiveBookingCount(routeKey?: string): number {
  const { user } = useSession();
  const userId = user?.id ?? null;
  const [state, setState] = useState<CountState>({ userId: null, count: 0 });

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const loadCount = () => {
      bookingsApi
        .list({ status: "ACTIVE", page: 1, pageSize: 1 })
        .then((res) => {
          if (!active) return;
          const total =
            typeof res.pagination?.totalItems === "number"
              ? res.pagination.totalItems
              : res.data.length;
          setState({ userId, count: total });
        })
        .catch(() => {
          // Silently preserve previous count on transient network issues
        });
    };

    loadCount();

    const handleChange = () => loadCount();
    window.addEventListener("jh:bookings-changed", handleChange);
    window.addEventListener("focus", handleChange);

    return () => {
      active = false;
      window.removeEventListener("jh:bookings-changed", handleChange);
      window.removeEventListener("focus", handleChange);
    };
  }, [userId, routeKey]);

  return userId && state.userId === userId ? state.count : 0;
}
