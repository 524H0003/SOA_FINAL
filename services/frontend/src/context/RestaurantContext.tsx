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

import { restaurantService } from "@/src/services/MockRestaurantService";
import { syncStateFromDevServer } from "@/src/services/mock/storage";
import type {
  CartItem,
  RestaurantState,
  ThemeMode,
  UserAccount,
  UserRole,
} from "@/src/types/restaurant";

const USER_STORAGE_KEY = "soa_hotpot_active_user_v1";
const SESSION_EXPIRES_KEY = "soa_hotpot_session_expires_v1";
const THEME_STORAGE_KEY = "soa_hotpot_theme_v1";
const QR_TOKEN_STORAGE_KEY = "soa_hotpot_qr_token_v1";
const LEGACY_TABLE_STORAGE_KEY = "soa_hotpot_table_v1";

/** Session Time-To-Live in milliseconds: 8 hours (standard operational shift). */
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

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
  /** Reloads synchronized state from service storage. */
  readonly refreshState: () => void;
  /** Switches active user by role for fast 6-actor demonstration. */
  readonly switchDemoRole: (role: UserRole) => void;
  /** Signs in by user identifier with 8-hour session TTL. */
  readonly signInUser: (userId: string) => void;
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
    restaurantService.getState(),
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = window.localStorage.getItem(USER_STORAGE_KEY);
    const expires = window.localStorage.getItem(SESSION_EXPIRES_KEY);
    return Boolean(saved && expires && Date.now() < Number(expires));
  });
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    const saved = window.localStorage.getItem(USER_STORAGE_KEY);
    const expires = window.localStorage.getItem(SESSION_EXPIRES_KEY);
    if (saved && expires && Date.now() < Number(expires)) {
      return saved;
    }
    return "USR-CUST";
  });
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
    if (activeQrToken.trim().length > 0 && resolvedQr === null) {
      setActiveQrTokenState("");
      window.localStorage.removeItem(QR_TOKEN_STORAGE_KEY);
    }
  }, [activeQrToken, resolvedQr]);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = () => {
      setState(restaurantService.getState());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV) {
      return undefined;
    }
    let cancelled = false;
    const pull = async () => {
      const remote = await syncStateFromDevServer();
      if (remote && !cancelled) {
        setState(remote);
      }
    };
    void pull();
    const timer = window.setInterval(() => {
      void pull();
    }, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const refreshState = useCallback(() => {
    setState(restaurantService.getState());
  }, []);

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

  const signInUser = useCallback((userId: string) => {
    setActiveUserId(userId);
    setIsAuthenticated(true);
    const expiresAt = Date.now() + SESSION_TTL_MS;
    window.localStorage.setItem(USER_STORAGE_KEY, userId);
    window.localStorage.setItem(SESSION_EXPIRES_KEY, String(expiresAt));
  }, []);

  const signOutUser = useCallback(() => {
    setActiveUserId("USR-CUST");
    setIsAuthenticated(false);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_EXPIRES_KEY);
    clearActiveQrToken();
  }, [clearActiveQrToken]);

  const switchDemoRole = useCallback(
    (role: UserRole) => {
      if (role === "CUSTOMER") {
        signOutUser();
        return;
      }
      const latest = restaurantService.getState();
      const matched = latest.users.find(
        (u) => u.role === role && u.status === "ACTIVE",
      );
      if (matched) {
        signInUser(matched.id);
      }
    },
    [signInUser, signOutUser],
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
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
      setSwitchingBranchName(targetBranch?.name ?? "chi nhánh mới");
      setIsSwitchingBranch(true);
      switchTimerRef.current = window.setTimeout(() => {
        const nextState = restaurantService.setActiveBranch(branchId);
        setState(nextState);
        setIsSwitchingBranch(false);
        setSwitchingBranchName("");
        switchTimerRef.current = null;
        if (targetBranch) {
          toast.success(`Đã chuyển sang ${targetBranch.name}.`);
        }
      }, 450);
    },
    [state.activeBranchId, state.branches],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const currentUser = useMemo<UserAccount>(() => {
    const found = state.users.find((u) => u.id === activeUserId);
    return found ?? state.users[0];
  }, [state.users, activeUserId]);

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
