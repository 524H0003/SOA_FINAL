import { useEffect, useState } from "react";

import { restaurantService } from "@/src/services/RealRestaurantService";
import type { ResolvedQrSession } from "@/src/services/RealRestaurantService";

/** Resolves a QR token to its table session via the live backend. */
export function useResolvedSession(
  token: string,
  refreshKey: unknown,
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
  }, [token, refreshKey]);

  return resolved;
}
