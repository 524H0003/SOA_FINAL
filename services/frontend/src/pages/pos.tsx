import { UtensilsCrossed } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  PageContainer,
  PosTableSwitcherBar,
  SplitPane,
  SplitPaneMain,
  SplitPaneSide,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import {
  buildPosDraftItem,
  buildPosTableTabs,
  buildQuickPickVouchers,
  filterPosDishes,
  PosMenuCatalogCard,
} from "@/components/pos/PosMenuCatalogCard";
import { usePosPaymentStatus } from "@/components/pos/usePosPaymentStatus";
import {
  aggregateOrderLines,
  PosModalsGroup,
} from "@/components/pos/PosModalsGroup";
import { PosSideTicketPanel } from "@/components/pos/PosSideTicketPanel";
import { usePosReceiptSummary } from "@/components/pos/usePosReceiptSummary";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type CartItem,
  type MenuItem,
  PERMISSIONS,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Target session and receipt identifier rendered in PaymentReceiptDialog. */
interface ReceiptTarget {
  /** Consolidated receipt identifier e.g. RCP-1001. */
  readonly receiptId: string;
  /** Dining session identifier whose paid rounds are displayed. */
  readonly sessionId: string;
}

/**
 * Service & POS split-pane workspace supporting deep-linked table routing,
 * submit-to-search stacked menu filtering, dish customization, unified table
 * ticket (draft + ordered + voucher + settlement), and table session closing.
 */
function PosPage(): React.JSX.Element {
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
  const [payMethodTab, setPayMethodTab] = useState<"CASH" | "QR">("CASH");
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [isConfirmingSePay, setIsConfirmingSePay] = useState<boolean>(false);
  const [paymentQrUrl, setPaymentQrUrl] = useState<string>("");
  const [paymentSessionId, setPaymentSessionId] = useState<string | null>(null);
  const [paymentTableNumber, setPaymentTableNumber] = useState<string>("");
  const [receiptTarget, setReceiptTarget] = useState<ReceiptTarget | null>(
    null,
  );

  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  useEffect(() => {
    if (
      tableParam &&
      state.tables.some(
        (t) =>
          t.id === tableParam &&
          t.branchId === state.activeBranchId &&
          t.status === "OCCUPIED",
      )
    ) {
      setSelectedTableId(tableParam);
      setPosDraft([]);
      setCashTendered("");
      setPayMethodTab("CASH");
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

  const confirmedPaymentOrder = usePosPaymentStatus(
    paymentQrUrl,
    paymentSessionId,
    state.orders,
    refreshState,
  );
  useEffect(() => {
    if (!paymentQrUrl || !paymentSessionId || !confirmedPaymentOrder) {
      return;
    }
    setQrOpen(false);
    setPaymentQrUrl("");
    setPaymentSessionId(null);
    setPaymentTableNumber("");
    setReceiptTarget({
      receiptId: confirmedPaymentOrder.receiptId ?? "",
      sessionId: paymentSessionId,
    });
    toast.success("Thanh toán đã được hệ thống xác nhận.");
  }, [paymentQrUrl, paymentSessionId, confirmedPaymentOrder]);
  const unpaidOrders = sessionOrders.filter(
    (o) => o.paymentStatus === "UNPAID",
  );
  const unpaidTotal = unpaidOrders.reduce((s, o) => s + o.finalTotal, 0);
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

  const quickPickVouchers = buildQuickPickVouchers(
    state.vouchers,
    state.activeBranchId,
  );
  const consolidatedItems = useMemo(
    () => aggregateOrderLines(sessionOrders),
    [sessionOrders],
  );
  const categories = useMemo(
    () => [
      "Tất cả",
      ...Array.from(new Set(state.menuItems.map((m) => m.category))),
    ],
    [state.menuItems],
  );
  const filteredDishes = useMemo(
    () => filterPosDishes(state.menuItems, activeCategory, dishQuery),
    [state.menuItems, activeCategory, dishQuery],
  );
  const tableTabs = buildPosTableTabs(occupiedTables, state.orders);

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
    appendDraftLine(buildPosDraftItem(dish));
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
    appendDraftLine(
      buildPosDraftItem(pickingDish, selectedModId, dishQty, dishNote),
    );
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
    toast.success(`Đã áp dụng mã ưu đãi ${evalRes.appliedCode}!`);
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
    toast.success(res.message);
  }

  /** Executes 1-step end-of-meal settlement, completes KDS, and frees table. */
  async function handleBatchPay(
    method: "PAID_CASH" | "PAID_ONLINE",
  ): Promise<void> {
    if (!sessionId) {
      return;
    }
    if (paymentQrUrl && paymentSessionId !== sessionId) {
      toast.error(
        "Hoàn tất hoặc đóng mã thanh toán đang chờ trước khi thu bàn khác.",
      );
      return;
    }
    if (posDraft.length > 0) {
      toast.error(
        "Còn món trong phiếu tạm chưa gửi bếp. Vui lòng gửi bếp " +
          "hoặc xóa khỏi phiếu tạm trước khi thu tiền.",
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
    const res = await restaurantService.settleAndCloseSession(
      sessionId,
      method,
      posVoucherCode,
    );
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    if (method === "PAID_ONLINE") {
      if (!res.data?.qrUrl) {
        toast.error("Máy chủ chưa trả về mã QR thanh toán.");
        return;
      }
      setPaymentQrUrl(res.data.qrUrl);
      setPaymentSessionId(sessionId);
      setPaymentTableNumber(activeTable?.tableNumber ?? "");
      toast.info(res.message);
      return;
    }
    setQrOpen(false);
    setPaymentQrUrl("");
    setPaymentSessionId(null);
    setPaymentTableNumber("");
    toast.success(res.message);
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
  }

  /** Creates an online payment attempt; only backend confirmation marks it paid. */
  async function handleCreateSePayPayment(): Promise<void> {
    if (isConfirmingSePay || !sessionId) {
      return;
    }
    if (paymentQrUrl) {
      refreshState();
      return;
    }
    setIsConfirmingSePay(true);
    try {
      await handleBatchPay("PAID_ONLINE");
    } finally {
      setIsConfirmingSePay(false);
    }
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
    const res = await restaurantService.closeTableSession(activeTable.id);
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setPosVoucherCode(null);
    setPosVoucherInput("");
    toast.success(res.message);
  }

  const parsedCash = Number(cashTendered.replace(/[^0-9]/g, "")) || 0;
  const changeAmount = Math.max(0, parsedCash - netUnpaidTotal);
  const draftTotal = posDraft.reduce((s, d) => s + d.unitPrice * d.quantity, 0);
  const activeBranchName =
    state.branches.find((b) => b.id === state.activeBranchId)?.name ??
    "Chi nhánh hiện tại";
  const receiptSummary = usePosReceiptSummary(
    receiptTarget?.sessionId ?? null,
    state.orders,
    state.branches,
    activeBranchName,
  );

  return (
    <BackofficeLayout
      sectionTitle="Bán hàng POS"
      requiredBit={PERMISSIONS.PAYMENT_MAN}
    >
      <PageContainer>
        <Stack gap="lg">
          {tableTabs.length > 0 && activeTable ? (
            <PosTableSwitcherBar
              tables={tableTabs}
              activeTableId={activeTable.id}
              onSelectTable={(id) => {
                if (paymentQrUrl || isConfirmingSePay) {
                  toast.error(
                    "Chờ xác nhận thanh toán đang chờ trước khi đổi bàn.",
                  );
                  return;
                }
                setSelectedTableId(id);
                setPosDraft([]);
                setCashTendered("");
                setPayMethodTab("CASH");
                setPosVoucherCode(null);
                setPosVoucherInput("");
              }}
            />
          ) : null}

          {!activeTable ? (
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UtensilsCrossed />
                </EmptyMedia>
                <EmptyTitle>Hiện chưa có bàn nào đang mở phiên</EmptyTitle>
                <EmptyDescription>
                  Vào mục Bàn ăn & Mã QR để mở phiên bàn khi khách vào quán.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <SplitPane>
              <SplitPaneMain>
                <PosMenuCatalogCard
                  tableNumber={activeTable.tableNumber}
                  categories={categories}
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                  dishQuery={dishQuery}
                  onDishQueryChange={setDishQuery}
                  filteredDishes={filteredDishes}
                  posDraft={posDraft}
                  isAdminMonitor={isAdminMonitor}
                  onQuickAdd={handleQuickAddPos}
                  onCustomize={handleOpenDishDialog}
                />
              </SplitPaneMain>

              <SplitPaneSide>
                <PosSideTicketPanel
                  tableNumber={activeTable.tableNumber}
                  isAdminMonitor={isAdminMonitor}
                  consolidatedItems={consolidatedItems}
                  posDraft={posDraft}
                  unpaidTotal={unpaidTotal}
                  posDiscount={posDiscount}
                  netUnpaidTotal={netUnpaidTotal}
                  draftTotal={draftTotal}
                  cookingRounds={hasCooking ? cookingRounds : 0}
                  posVoucherInput={posVoucherInput}
                  posVoucherCode={posVoucherCode}
                  quickPickVouchers={quickPickVouchers}
                  payMethodTab={payMethodTab}
                  cashTendered={cashTendered}
                  parsedCash={parsedCash}
                  changeAmount={changeAmount}
                  onVoucherInputChange={setPosVoucherInput}
                  onApplyVoucher={handleApplyPosVoucher}
                  onClearVoucher={handleClearPosVoucher}
                  onUpdateDraftQty={handleUpdateDraftQty}
                  onRemoveDraftLine={handleRemoveDraftLine}
                  onDiscardDraft={() => setPosDraft([])}
                  onSendDraft={() => void handleSendPosDraft()}
                  onPayMethodChange={setPayMethodTab}
                  onCashTenderedChange={setCashTendered}
                  onPayCash={() => void handleBatchPay("PAID_CASH")}
                  onOpenQr={() => setQrOpen(true)}
                  onCloseSession={() => void handleCloseSession()}
                />
              </SplitPaneSide>
            </SplitPane>
          )}
        </Stack>
      </PageContainer>

      <PosModalsGroup
        pickingDish={pickingDish}
        selectedModId={selectedModId}
        dishQty={dishQty}
        dishNote={dishNote}
        pickingTotalPrice={pickingTotalPrice}
        onCloseCustomize={() => setPickingDish(null)}
        onSelectModId={setSelectedModId}
        onDishQtyChange={setDishQty}
        onDishNoteChange={setDishNote}
        onConfirmCustomize={handleConfirmCustomizeDish}
        qrOpen={qrOpen}
        onCloseQr={() => {
          setQrOpen(false);
        }}
        activeBranchName={activeBranchName}
        activeTableNumber={paymentTableNumber || activeTable?.tableNumber || ""}
        qrValue={paymentQrUrl}
        netUnpaidTotal={netUnpaidTotal}
        isConfirmingSePay={isConfirmingSePay}
        onConfirmSePay={() => void handleCreateSePayPayment()}
        receiptOpen={receiptTarget !== null && receiptSummary.orders.length > 0}
        onCloseReceipt={() => setReceiptTarget(null)}
        receiptId={receiptTarget?.receiptId ?? ""}
        receiptBranchName={receiptSummary.branchName}
        latestPaidOrder={receiptSummary.latestOrder}
        receiptRoundCount={receiptSummary.orders.length}
        receiptItems={receiptSummary.items}
        receiptSubtotal={receiptSummary.subtotal}
        receiptDiscount={receiptSummary.discount}
        receiptVoucherLabel={receiptSummary.voucherLabel}
        receiptFinalTotal={receiptSummary.finalTotal}
        onPrintReceipt={() => {
          window.print();
          toast.info("Đã gửi lệnh in biên nhận.");
        }}
      />
    </BackofficeLayout>
  );
}

export default PosPage;
