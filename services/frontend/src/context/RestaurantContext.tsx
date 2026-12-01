/**
 * RestaurantContext Provider coordinating HttpOnly cookie session hydration,
 * live backend synchronization, QR table binding, cart state, and theme mode.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/RealRestaurantService";
import type {
  CartItem,
  OperationResult,
  RestaurantState,
  ThemeMode,
  UserAccount,
  UserRole,
} from "@/src/types/restaurant";
import type { RestaurantContextValue } from "./RestaurantContextTypes";
import { useRestaurantOperations } from "./useRestaurantOperations";

export type { RestaurantContextValue } from "./RestaurantContextTypes";

const THEME_STORAGE_KEY = "soa_hotpot_theme_v1";
const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";
const LEGACY_TABLE_STORAGE_KEY = "soa_hotpot_table_v1";

const GUEST_CUSTOMER: UserAccount = {
  id: "USR-CUST",
  email: "",
  phone: "",
  fullName: "Khách hàng",
  role: "CUSTOMER",
  bitmask: 0,
  status: "ACTIVE",
};

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

/** Props accepted by RestaurantProvider wrapper component. */
export interface RestaurantProviderProps {
  /** Child React nodes wrapped by context provider. */
  readonly children: React.ReactNode;
}

/** Provides synchronized backend state, cart, HttpOnly cookie auth, and theme. */
export function RestaurantProvider({
  children,
}: RestaurantProviderProps): React.JSX.Element {
  const [state, setState] = useState<RestaurantState>(() =>
    restaurantService.getState(),
  );
  const [authenticatedUser, setAuthenticatedUser] =
    useState<UserAccount | null>(null);
  const [isSessionReady, setIsSessionReady] = useState<boolean>(false);
  const [activeQrToken, setActiveQrTokenState] = useState<string>(() => {
    window.localStorage.removeItem(LEGACY_TABLE_STORAGE_KEY);
    return window.sessionStorage.getItem(QR_TOKEN_STORAGE_KEY) ?? "";
  });
  const [cart, setCart] = useState<readonly CartItem[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });
  const [isSwitchingBranch, setIsSwitchingBranch] = useState<boolean>(false);
  const [switchingBranchName, setSwitchingBranchName] = useState<string>("");
  const mountedRef = useRef<boolean>(true);

  const refreshState = useCallback(() => {
    setState(restaurantService.getState());
    void (async () => {
      const verified = await restaurantService.verifyCurrentSession();
      if (mountedRef.current) {
        setAuthenticatedUser(verified);
        setIsSessionReady(true);
      }
      const live = verified
        ? await restaurantService.syncState(undefined, verified.bitmask)
        : await restaurantService.syncPublicState();
      if (mountedRef.current) {
        setState(live);
      }
    })();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void (async () => {
      const verified = await restaurantService.verifyCurrentSession();
      if (mountedRef.current) {
        setAuthenticatedUser(verified);
        setIsSessionReady(true);
      }
      const live = verified
        ? await restaurantService.syncState(undefined, verified.bitmask)
        : await restaurantService.syncPublicState();
      if (mountedRef.current) {
        setState(live);
      }
    })();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const resolvedQr = useMemo(() => {
    const clean = activeQrToken.trim();
    if (clean.length === 0) {
      return null;
    }
    const session = state.sessions.find((s) => s.qrToken === clean);
    if (!session) {
      return null;
    }
    const table = state.tables.find(
      (t) =>
        t.id === session.tableId &&
        t.status === "OCCUPIED" &&
        t.activeSessionId === session.id,
    );
    return table ? { table, session } : null;
  }, [activeQrToken, state.sessions, state.tables]);

  const selectedTableId = resolvedQr?.table.id ?? "";

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const setActiveQrToken = useCallback((token: string) => {
    const clean = token.trim();
    setActiveQrTokenState(clean);
    if (clean.length > 0) {
      window.sessionStorage.setItem(QR_TOKEN_STORAGE_KEY, clean);
    } else {
      window.sessionStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, []);

  const clearActiveQrToken = useCallback(() => {
    setActiveQrTokenState("");
    window.sessionStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    setCart([]);
  }, []);

  const loginWithCredentials = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<OperationResult<UserAccount>> => {
      const res = await restaurantService.login(email, password);
      if (res.ok && res.data) {
        setAuthenticatedUser(res.data);
        try {
          const live = await restaurantService.syncState(
            res.data.branchId ?? undefined,
            res.data.bitmask,
          );
          if (mountedRef.current) {
            setState(live);
          }
        } catch {
          // Non-fatal post-login sync failure; keep authenticated session active.
        }
      }
      return res;
    },
    [],
  );

  const signInUser = useCallback((userId: string) => {
    const found = restaurantService
      .getState()
      .users.find((u) => u.id === userId);
    if (found) {
      setAuthenticatedUser(found);
    }
  }, []);

  const signOutUser = useCallback(() => {
    setAuthenticatedUser(null);
    clearActiveQrToken();
    void restaurantService.logout().then(() => {
      setState(restaurantService.getState());
      void restaurantService.syncPublicState().then((live) => {
        if (mountedRef.current) {
          setState(live);
        }
      });
    });
  }, [clearActiveQrToken]);

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      if (role === "CUSTOMER") {
        signOutUser();
        return;
      }
      const matched = restaurantService
        .getState()
        .users.find((u) => u.role === role && u.status === "ACTIVE");
      if (matched) {
        setAuthenticatedUser(matched);
      }
    },
    [signOutUser],
  );

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.lineKey === item.lineKey);
      if (idx === -1) {
        return [...prev, item];
      }
      return prev.map((c) =>
        c.lineKey === item.lineKey
          ? { ...c, quantity: c.quantity + item.quantity }
          : c,
      );
    });
  }, []);

  const updateCartQty = useCallback((lineKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.lineKey === lineKey ? { ...c, quantity: c.quantity + delta } : c,
        )
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((lineKey: string) => {
    setCart((prev) => prev.filter((c) => c.lineKey !== lineKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const selectBranch = useCallback(
    (branchId: string) => {
      if (state.activeBranchId === branchId) {
        return;
      }
      const targetBranch = state.branches.find((b) => b.id === branchId);
      setSwitchingBranchName(targetBranch?.name ?? "chi nhánh mới");
      setIsSwitchingBranch(true);
      const optimistic = restaurantService.setActiveBranch(branchId);
      setState(optimistic);
      void restaurantService
        .syncState(branchId, authenticatedUser?.bitmask ?? 0)
        .then((live) => {
          if (!mountedRef.current) {
            return;
          }
          setState(live);
          setIsSwitchingBranch(false);
          setSwitchingBranchName("");
          if (targetBranch) {
            toast.success(`Đã chuyển sang ${targetBranch.name}.`);
          }
        });
    },
    [authenticatedUser?.bitmask, state.activeBranchId, state.branches],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const currentUser = authenticatedUser ?? GUEST_CUSTOMER;
  const isAuthenticated = authenticatedUser !== null;
  const operations = useRestaurantOperations(refreshState);

  const contextValue = useMemo<RestaurantContextValue>(
    () => ({
      state,
      currentUser,
      isAuthenticated,
      isSessionReady,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
      loginWithCredentials,
      switchDemoRole,
      signInUser,
      signOutUser,
      setActiveQrToken,
      clearActiveQrToken,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      selectBranch,
      toggleTheme,
      ...operations,
    }),
    [
      state,
      currentUser,
      isAuthenticated,
      isSessionReady,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
      loginWithCredentials,
      switchDemoRole,
      signInUser,
      signOutUser,
      setActiveQrToken,
      clearActiveQrToken,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      selectBranch,
      toggleTheme,
      operations,
    ],
  );

  return (
    <RestaurantContext.Provider value={contextValue}>
      {children}
    </RestaurantContext.Provider>
  );
}

/** Hook consuming RestaurantContext with runtime invariant guard. */
export function useRestaurant(): RestaurantContextValue {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error("useRestaurant must be used inside RestaurantProvider.");
  }
  return ctx;
}
