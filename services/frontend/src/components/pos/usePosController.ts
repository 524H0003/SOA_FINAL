import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { type PosTableTab } from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { type CartItem, type MenuItem } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import { buildConsolidatedItems, type ReceiptTarget } from "./posTypes";
import { usePosQrPayment } from "./usePosQrPayment";

/** Controller hook for POS workspace state and actions. */
export function usePosController() {
  const [searchParams] = useSearchParams();
  const tableParam = searchParams.get("table");
  const { state, currentUser, refreshState } = useRestaurant();
  const isAdminMonitor = currentUser?.role === "ADMIN";

  const occupiedTables = state.tables.filter(
    (t) => t.branchId === state.activeBranchId && t.status === "OCCUPIED",
  );

  const [selectedTableId, setSelectedTableId] = useState<string>(
    occupiedTables[0]?.id ?? "",
  );
  const [activeCategory, setActiveCategory] = useState<string>("Tất cả");
  const [dishQuery, setDishQuery] = useState<string>("");
  const [posDraft, setPosDraft] = useState<readonly CartItem[]>([]);
  const [posVoucherInput, setPosVoucherInput] = useState<string>("");
  const [posVoucherCode, setPosVoucherCode] = useState<string | null>(null);
  const [cashTendered, setCashTendered] = useState<string>("");
  const [payMethodTab, setPayMethodTab] = useState<"CASH" | "QR">("QR");
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [receiptTarget, setReceiptTarget] = useState<ReceiptTarget | null>(
    null,
  );

  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  const appliedTableParamRef = useRef<string | null>(null);

  useEffect(() => {
    if (!tableParam) {
      appliedTableParamRef.current = null;
      return;
    }
    if (appliedTableParamRef.current === tableParam) {
      return;
    }
    if (
      state.tables.some(
        (t) =>
          t.id === tableParam &&
          t.branchId === state.activeBranchId &&
          t.status === "OCCUPIED",
      )
    ) {
      appliedTableParamRef.current = tableParam;
      setSelectedTableId(tableParam);
      setPosDraft([]);
      setCashTendered("");
      setPayMethodTab("QR");
      setPosVoucherCode(null);
      setPosVoucherInput("");
    }
  }, [tableParam, state.tables, state.activeBranchId]);

  const activeTable =
    occupiedTables.find((t) => t.id === selectedTableId) ?? occupiedTables[0];
  const sessionId = activeTable?.activeSessionId ?? null;

  const sessionOrders = useMemo(
    () =>
      sessionId
        ? state.orders.filter(
            (o) => o.sessionId === sessionId && o.status !== "CANCELLED",
          )
        : [],
    [sessionId, state.orders],
  );
  const unpaidOrders = sessionOrders.filter(
    (o) => o.paymentStatus === "UNPAID",
  );
  const unpaidTotal = unpaidOrders.reduce((s, o) => s + o.finalTotal, 0);
  const paidOrders = sessionOrders.filter((o) => o.paymentStatus !== "UNPAID");
  const paidTotal = paidOrders.reduce((s, o) => s + o.finalTotal, 0);
  const hasOrdered = sessionOrders.length > 0;
  const cookingRounds = sessionOrders.filter(
    (o) => o.status === "PENDING_KITCHEN" || o.status === "PREPARING",
  ).length;
  const hasCooking = cookingRounds > 0;

  const voucherEval = restaurantService.evaluateVoucher(
    state.vouchers,
    posVoucherCode,
    unpaidTotal,
    state.activeBranchId,
  );
  const posDiscount = voucherEval.discountAmount;
  const netUnpaidTotal = Math.max(0, unpaidTotal - posDiscount);

  const todayYmd = new Date().toISOString().slice(0, 10);
  const quickPickVouchers = state.vouchers
    .filter(
      (v) =>
        v.isActive &&
        v.isPublic !== false &&
        (!v.validFrom || todayYmd >= v.validFrom) &&
        todayYmd <= v.validUntil &&
        (!v.branchId || v.branchId === state.activeBranchId) &&
        v.heldCount + v.consumedCount < v.usageLimit,
    )
    .map((v) => ({
      code: v.code,
      subtitle:
        v.discountType === "PERCENT"
          ? `Giảm ${v.discountValue}%`
          : `Giảm ${formatVnd(v.discountValue)}`,
    }));

  const consolidatedItems = useMemo(
    () =>
      buildConsolidatedItems(
        unpaidOrders.length > 0 ? unpaidOrders : paidOrders,
      ),
    [unpaidOrders, paidOrders],
  );

  const categories = useMemo(() => {
    const unique = new Set<string>();
    for (const m of state.menuItems) {
      unique.add(m.category);
    }
    return ["Tất cả", ...Array.from(unique)];
  }, [state.menuItems]);

  const filteredDishes = useMemo(() => {
    const clean = dishQuery.trim().toLowerCase();
    return state.menuItems.filter((m) => {
      const catMatch =
        activeCategory === "Tất cả" || m.category === activeCategory;
      if (!catMatch) {
        return false;
      }
      return clean.length === 0 || m.name.toLowerCase().includes(clean);
    });
  }, [state.menuItems, activeCategory, dishQuery]);

  const tableTabs: readonly PosTableTab[] = occupiedTables.map((t) => {
    const tblOrders = t.activeSessionId
      ? state.orders.filter(
          (o) => o.sessionId === t.activeSessionId && o.status !== "CANCELLED",
        )
      : [];
    const tblUnpaidTotal = tblOrders
      .filter((o) => o.paymentStatus === "UNPAID")
      .reduce((sum, o) => sum + o.finalTotal, 0);
    const tblPaidTotal = tblOrders
      .filter((o) => o.paymentStatus !== "UNPAID")
      .reduce((sum, o) => sum + o.finalTotal, 0);

    return {
      id: t.id,
      tableNumber: t.tableNumber,
      areaName: t.areaName,
      billState:
        tblUnpaidTotal > 0 ? "UNPAID" : tblOrders.length > 0 ? "PAID" : "EMPTY",
      billTotalText: formatVnd(
        tblUnpaidTotal > 0 ? tblUnpaidTotal : tblPaidTotal,
      ),
    };
  });

  const currentModifier = pickingDish?.modifiers.find(
    (m) => m.id === selectedModId,
  );
  const pickingUnitPrice =
    (pickingDish?.price ?? 0) + (currentModifier?.additionalPrice ?? 0);
  const pickingTotalPrice = pickingUnitPrice * dishQty;

  /** Adds a dish entry with chosen modifier, qty, and note to POS draft. */
  function appendDraftLine(item: CartItem): void {
    setPosDraft((prev) => {
      const exists = prev.some((c) => c.lineKey === item.lineKey);
      if (!exists) {
        return [...prev, item];
      }
      return prev.map((c) =>
        c.lineKey === item.lineKey
          ? { ...c, quantity: c.quantity + item.quantity }
          : c,
      );
    });
  }

  /** Adds a quick default-modifier dish to service POS draft list. */
  function handleQuickAddPos(dish: MenuItem): void {
    const mod = dish.modifiers[0];
    const modId = mod?.id ?? "DEF";
    const lineKey = `${dish.id}::${modId}::POS`;
    const price = Math.max(0, dish.price + (mod?.additionalPrice ?? 0));
    appendDraftLine({
      lineKey,
      menuItemId: dish.id,
      name: dish.name,
      station: dish.station,
      modifierId: modId,
      modifierName: mod?.name ?? "Tiêu chuẩn",
      quantityFactor: mod?.quantityFactor ?? 1,
      unitPrice: price,
      quantity: 1,
      note: "",
      imageUrl: dish.imageUrl,
    });
  }

  /** Opens dish modifier and kitchen note dialog for table order assistance. */
  function handleOpenDishDialog(dish: MenuItem): void {
    setPickingDish(dish);
    setSelectedModId(dish.modifiers[0]?.id ?? "");
    setDishNote("");
    setDishQty(1);
  }

  /** Confirms customized dish addition into the active POS draft ticket. */
  function handleConfirmCustomizeDish(): void {
    if (!pickingDish) {
      return;
    }
    const mod =
      pickingDish.modifiers.find((m) => m.id === selectedModId) ??
      pickingDish.modifiers[0];
    const modId = mod?.id ?? "DEF";
    const modName = mod?.name ?? "Tiêu chuẩn";
    const factor = mod?.quantityFactor ?? 1;
    const unitPrice = Math.max(
      0,
      pickingDish.price + (mod?.additionalPrice ?? 0),
    );
    const cleanNote = dishNote.trim();
    appendDraftLine({
      lineKey: `${pickingDish.id}::${modId}::${cleanNote || "DEF"}`,
      menuItemId: pickingDish.id,
      name: pickingDish.name,
      station: pickingDish.station,
      modifierId: modId,
      modifierName: modName,
      quantityFactor: factor,
      unitPrice,
      quantity: dishQty,
      note: cleanNote,
      imageUrl: pickingDish.imageUrl,
    });
    setPickingDish(null);
  }

  /** Adjusts quantity of a POS draft line, removing when quantity reaches 0. */
  function handleUpdateDraftQty(lineKey: string, delta: number): void {
    setPosDraft((prev) =>
      prev
        .map((c) =>
          c.lineKey === lineKey ? { ...c, quantity: c.quantity + delta } : c,
        )
        .filter((c) => c.quantity > 0),
    );
  }

  /** Removes a line completely from the POS draft order. */
  function handleRemoveDraftLine(lineKey: string): void {
    setPosDraft((prev) => prev.filter((c) => c.lineKey !== lineKey));
  }

  /** Evaluates and applies a promotional voucher code on the POS ticket. */
  function handleApplyPosVoucher(overrideCode?: string): void {
    const candidate = overrideCode ?? posVoucherInput;
    if (overrideCode && posVoucherCode === overrideCode) {
      handleClearPosVoucher();
      return;
    }
    const evalRes = restaurantService.evaluateVoucher(
      state.vouchers,
      candidate,
      unpaidTotal,
      state.activeBranchId,
    );
    if (!evalRes.ok) {
      toast.error(evalRes.message);
      return;
    }
    setPosVoucherCode(evalRes.appliedCode);
    setPosVoucherInput(evalRes.appliedCode ?? "");
  }

  /** Clears applied voucher code from the current POS ticket. */
  function handleClearPosVoucher(): void {
    setPosVoucherCode(null);
    setPosVoucherInput("");
  }

  /** Submits POS draft items as a new round to the kitchen for selected table. */
  async function handleSendPosDraft(): Promise<void> {
    if (!activeTable || posDraft.length === 0) {
      return;
    }
    const res = await restaurantService.placeOrder({
      tableId: activeTable.id,
      items: posDraft,
      voucherCode: null,
      payOnlineNow: false,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setPosDraft([]);
    refreshState();
  }

  /**
   * Executes end-of-meal settlement and keeps table in paid state until
   * cleared.
   */
  async function handleBatchPay(
    method: "PAID_CASH" | "PAID_ONLINE",
  ): Promise<void> {
    if (!sessionId || isPaying) {
      return;
    }
    if (posDraft.length > 0) {
      toast.error(
        "Còn món trong phiếu tạm chưa gửi bếp. Vui lòng gửi bếp " +
          "hoặc xóa khỏi phiếu tạm trước khi thu tiền.",
      );
      return;
    }
    if (sessionOrders.some((o) => o.status !== "COMPLETED")) {
      toast.error(
        "Bàn còn đơn chưa hoàn tất trên KDS. Vui lòng chờ bếp/bar ra đủ món trước khi thanh toán.",
      );
      return;
    }
    if (
      method === "PAID_CASH" &&
      parsedCash > 0 &&
      parsedCash < netUnpaidTotal
    ) {
      toast.error(
        `Tiền khách đưa còn thiếu ${formatVnd(netUnpaidTotal - parsedCash)}.`,
      );
      return;
    }
    setIsPaying(true);
    try {
      const res = await restaurantService.paySessionOrders(
        sessionId,
        method,
        posVoucherCode,
      );
      cancelSePaySimulation();
      setQrOpen(false);
      if (!res.ok) {
        void Promise.resolve(refreshState());
        toast.error(res.message);
        return;
      }
      if (res.data) {
        setReceiptTarget({
          receiptId:
            res.data.receiptId ?? `RCP-${activeTable?.tableNumber ?? ""}`,
          sessionId,
        });
      }
      setCashTendered("");
      setPayMethodTab("CASH");
      setPosVoucherCode(null);
      setPosVoucherInput("");
      void Promise.resolve(refreshState());
    } finally {
      setIsPaying(false);
    }
  }

  const {
    qrOpen,
    setQrOpen,
    qrSession,
    isCreatingQr,
    isConfirmingSePay,
    cancelSePaySimulation,
    handleOpenQrPayment: rawOpenQrPayment,
  } = usePosQrPayment(
    sessionId,
    netUnpaidTotal,
    () => {
      cancelSePaySimulation();
      setQrOpen(false);
      void Promise.resolve(refreshState());
      if (sessionId) {
        setReceiptTarget({
          receiptId:
            qrSession?.referenceCode ?? `RCP-${activeTable?.tableNumber ?? ""}`,
          sessionId,
        });
      }
      setPosVoucherCode(null);
      setPosVoucherInput("");
    },
    posVoucherCode,
  );

  /** Guards QR payment until all KDS orders are completed. */
  function handleOpenQrPayment(): void {
    if (sessionOrders.some((o) => o.status !== "COMPLETED")) {
      toast.error(
        "Bàn còn đơn chưa hoàn tất trên KDS. Vui lòng chờ bếp/bar ra đủ món trước khi thanh toán.",
      );
      return;
    }
    void rawOpenQrPayment();
  }

  /** Closes active table session after verifying settlement and empty draft. */
  async function handleCloseSession(): Promise<void> {
    if (!activeTable) {
      return;
    }
    if (posDraft.length > 0) {
      toast.error(
        "Còn món trong phiếu tạm chưa gửi bếp. Vui lòng xử lý trước khi đóng bàn.",
      );
      return;
    }
    if (sessionOrders.some((o) => o.status !== "COMPLETED")) {
      toast.error(
        "Bàn còn đơn đang xử lý trên KDS. Vui lòng hoàn tất món trên KDS trước khi trả bàn trống.",
      );
      return;
    }
    const res = await restaurantService.closeTableSession(activeTable.id);
    refreshState();
    if (!res.ok) {
      const msg = res.message.includes("incomplete or unpaid")
        ? "Bàn còn đơn chưa hoàn tất trên KDS hoặc chưa thanh toán, vui lòng kiểm tra lại."
        : res.message;
      toast.error(msg);
      return;
    }
    setPosVoucherCode(null);
    setPosVoucherInput("");
  }

  const parsedCash = Number(cashTendered.replace(/[^0-9]/g, "")) || 0;
  const changeAmount = Math.max(0, parsedCash - netUnpaidTotal);
  const draftTotal = posDraft.reduce((s, d) => s + d.unitPrice * d.quantity, 0);

  const receiptOrders = useMemo(
    () =>
      receiptTarget
        ? state.orders.filter(
            (o) =>
              o.sessionId === receiptTarget.sessionId &&
              o.status !== "CANCELLED",
          )
        : [],
    [receiptTarget, state.orders],
  );

  const receiptItems = useMemo(
    () => buildConsolidatedItems(receiptOrders),
    [receiptOrders],
  );

  const receiptSubtotal = receiptOrders.reduce((s, o) => s + o.subtotal, 0);
  const receiptDiscount = receiptOrders.reduce(
    (s, o) => s + o.discountAmount,
    0,
  );
  const receiptFinalTotal = receiptOrders.reduce((s, o) => s + o.finalTotal, 0);
  const receiptVoucherCodes = Array.from(
    new Set(
      receiptOrders
        .map((o) => o.voucherCode)
        .filter((v): v is string => v !== null),
    ),
  );
  const latestPaidOrder = receiptOrders[receiptOrders.length - 1];
  const activeBranchName =
    state.branches.find((b) => b.id === state.activeBranchId)?.name ??
    "Lẩu À la carte — Quận 1";
  const receiptBranchName =
    state.branches.find((b) => b.id === latestPaidOrder?.branchId)?.name ??
    activeBranchName;

  return {
    state,
    currentUser,
    refreshState,
    isAdminMonitor,
    occupiedTables,
    selectedTableId,
    setSelectedTableId,
    activeCategory,
    setActiveCategory,
    dishQuery,
    setDishQuery,
    posDraft,
    setPosDraft,
    posVoucherInput,
    setPosVoucherInput,
    posVoucherCode,
    setPosVoucherCode,
    cashTendered,
    setCashTendered,
    payMethodTab,
    setPayMethodTab,
    isPaying,
    qrOpen,
    setQrOpen,
    qrSession,
    isCreatingQr,
    isConfirmingSePay,
    receiptTarget,
    setReceiptTarget,
    pickingDish,
    setPickingDish,
    selectedModId,
    setSelectedModId,
    dishNote,
    setDishNote,
    dishQty,
    setDishQty,
    cancelSePaySimulation,
    activeTable,
    sessionId,
    sessionOrders,
    unpaidOrders,
    unpaidTotal,
    paidTotal,
    hasOrdered,
    cookingRounds,
    hasCooking,
    voucherEval,
    posDiscount,
    netUnpaidTotal,
    quickPickVouchers,
    consolidatedItems,
    categories,
    filteredDishes,
    tableTabs,
    currentModifier,
    pickingUnitPrice,
    pickingTotalPrice,
    handleQuickAddPos,
    handleOpenDishDialog,
    handleConfirmCustomizeDish,
    handleUpdateDraftQty,
    handleRemoveDraftLine,
    handleApplyPosVoucher,
    handleClearPosVoucher,
    handleSendPosDraft,
    handleBatchPay,
    handleOpenQrPayment,
    handleCloseSession,
    parsedCash,
    changeAmount,
    draftTotal,
    receiptOrders,
    receiptItems,
    receiptSubtotal,
    receiptDiscount,
    receiptFinalTotal,
    receiptVoucherCodes,
    latestPaidOrder,
    activeBranchName,
    receiptBranchName,
  };
}

/** Return type of usePosController. */
export type PosController = ReturnType<typeof usePosController>;
