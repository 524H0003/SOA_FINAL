import { useEffect, useMemo, useState } from "react";

import { restaurantService } from "@/src/services/RealRestaurantService";
import type { ResolvedQrSession } from "@/src/services/RealRestaurantService";
import type { DiningTable } from "@/src/types/restaurant";

/** Resolves a QR token to its table session via the live backend. */
export function useResolvedSession(
  token: string,
  tablesOrKey: readonly DiningTable[] | unknown,
): ResolvedQrSession | null {
  const [resolved, setResolved] = useState<ResolvedQrSession | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (token.trim().length === 0) {
      setResolved(null);
      return undefined;
    }
    void restaurantService.resolveSessionByQrToken(token).then((res) => {
      if (!cancelled) {
        setResolved(res);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return useMemo(() => {
    if (!resolved) {
      return null;
    }
    if (Array.isArray(tablesOrKey)) {
      const tables: readonly DiningTable[] = tablesOrKey;
      const matched = tables.find((t) => t.id === resolved.table.id);
      if (matched) {
        return { ...resolved, table: matched };
      }
    }
    return resolved;
  }, [resolved, tablesOrKey]);
}
