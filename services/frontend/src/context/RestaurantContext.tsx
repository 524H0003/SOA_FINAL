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

import { authApi } from "@/src/services/api/auth";
import {
  clearStoredUser,
  GUEST_USER,
  getStoredUser,
  hasActiveSession,
  storeUser,
} from "@/src/services/authSession";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { createEmptyRestaurantState } from "@/src/services/real-service/StateService";
import type {
  CartItem,
  RestaurantState,
  ThemeMode,
  UserAccount,
} from "@/src/types/restaurant";

const THEME_STORAGE_KEY = "soa_hotpot_theme_v1";
const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";
const LEGACY_TABLE_STORAGE_KEY = "soa_hotpot_table_v1";

/** React context contract exposed across customer and backoffice spaces. */
export interface RestaurantContextValue {
  /** Synchronized global restaurant state. */
  readonly state: RestaurantState;
  /** Currently signed-in user account. */
  readonly currentUser: UserAccount;
  /** Whether user holds an active authenticated session within 8h TTL. */
  readonly isAuthenticated: boolean;
  /** Validated opaque QR session token bound to the seated table. */
  readonly activeQrToken: string;
  /** Active seated table id derived strictly from activeQrToken (or empty). */
  readonly selectedTableId: string;
  /** Draft cart lines before order round submission. */
  readonly cart: readonly CartItem[];
  /** Current light or dark theme preference. */
  readonly theme: ThemeMode;
  /** True while switching active branch & synchronizing branch datasets. */
  readonly isSwitchingBranch: boolean;
  /** Target branch name displayed during branch transition loading. */
  readonly switchingBranchName: string;
  /** Reloads synchronized state from backend APIs. */
  readonly refreshState: () => Promise<void>;
  /** Signs in with an authenticated backend user projection. */
  readonly signInUser: (user: UserAccount) => void;
  /** Terminates active shift session and reverts to customer identity. */
  readonly signOutUser: () => void;
  /** Binds this device to a verified table session QR token. */
  readonly setActiveQrToken: (token: string) => void;
  /** Releases bound table session token from this device. */
  readonly clearActiveQrToken: () => void;
  /** Adds a dish customization line into the cart. */
  readonly addToCart: (item: CartItem) => void;
  /** Changes quantity of a cart line, removing when quantity <= 0. */
  readonly updateCartQty: (lineKey: string, delta: number) => void;
  /** Removes a line item from cart. */
  readonly removeFromCart: (lineKey: string) => void;
  /** Empties the customer cart. */
  readonly clearCart: () => void;
  /** Switches active branch id. */
  readonly selectBranch: (branchId: string) => void;
  /** Toggles between light and dark theme modes. */
  readonly toggleTheme: () => void;
}

const RestaurantContext = createContext<RestaurantContextValue | null>(null);

/** Props accepted by RestaurantProvider wrapper component. */
export interface RestaurantProviderProps {
  /** Child React nodes wrapped by context provider. */
  readonly children: React.ReactNode;
}

/** Provides synchronized state, cart, RBAC user session, and theme toggle. */
export function RestaurantProvider({
  children,
}: RestaurantProviderProps): React.JSX.Element {
  const [state, setState] = useState<RestaurantState>(() =>
    createEmptyRestaurantState(),
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    hasActiveSession(),
  );
  const [activeUser, setActiveUser] = useState<UserAccount>(
    () => getStoredUser() ?? GUEST_USER,
  );
  const [sessionsLoaded, setSessionsLoaded] = useState<boolean>(false);
  const [activeQrToken, setActiveQrTokenState] = useState<string>(() => {
    window.localStorage.removeItem(LEGACY_TABLE_STORAGE_KEY);
    return window.localStorage.getItem(QR_TOKEN_STORAGE_KEY) ?? "";
  });
  const [cart, setCart] = useState<readonly CartItem[]>([]);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  });
  const [isSwitchingBranch, setIsSwitchingBranch] = useState<boolean>(false);
  const [switchingBranchName, setSwitchingBranchName] = useState<string>("");
  const switchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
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
    if (
      sessionsLoaded &&
      activeQrToken.trim().length > 0 &&
      resolvedQr === null
    ) {
      setActiveQrTokenState("");
      window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, [activeQrToken, resolvedQr, sessionsLoaded]);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const loadState = useCallback(async () => {
    const nextState = await restaurantService.loadState();
    setState(nextState);
    setSessionsLoaded(true);
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  useEffect(() => {
    const handleStorage = () => {
      void loadState();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [loadState]);

  const refreshState = useCallback(() => loadState(), [loadState]);

  const setActiveQrToken = useCallback((token: string) => {
    const clean = token.trim();
    setActiveQrTokenState(clean);
    if (clean.length > 0) {
      window.localStorage.setItem(QR_TOKEN_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, []);

  const clearActiveQrToken = useCallback(() => {
    setActiveQrTokenState("");
    window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    setCart([]);
  }, []);

  const signInUser = useCallback(
    (user: UserAccount) => {
      storeUser(user);
      setActiveUser(user);
      setIsAuthenticated(true);
      void loadState();
    },
    [loadState],
  );

  const signOutUser = useCallback(() => {
    void authApi.logout();
    clearStoredUser();
    setActiveUser(GUEST_USER);
    setIsAuthenticated(false);
    clearActiveQrToken();
    void loadState();
  }, [clearActiveQrToken, loadState]);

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
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
      setSwitchingBranchName(targetBranch?.name ?? "chi nhánh mới");
      setIsSwitchingBranch(true);
      switchTimerRef.current = window.setTimeout(() => {
        restaurantService.setActiveBranch(branchId);
        void loadState()
          .then(() => {
            if (targetBranch) {
              toast.success(`Đã chuyển sang ${targetBranch.name}.`);
            }
          })
          .finally(() => {
            setIsSwitchingBranch(false);
            setSwitchingBranchName("");
            switchTimerRef.current = null;
          });
      }, 450);
    },
    [loadState, state.activeBranchId, state.branches],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const currentUser = useMemo<UserAccount>(() => {
    const found = state.users.find((u) => u.id === activeUser.id);
    return found ?? activeUser;
  }, [state.users, activeUser]);

  const contextValue = useMemo<RestaurantContextValue>(
    () => ({
      state,
      currentUser,
      isAuthenticated,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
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
    }),
    [
      state,
      currentUser,
      isAuthenticated,
      activeQrToken,
      selectedTableId,
      cart,
      theme,
      isSwitchingBranch,
      switchingBranchName,
      refreshState,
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
