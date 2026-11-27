import { Banknote, DoorClosed, QrCode, UtensilsCrossed, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  type ConsolidatedBillItem,
  GridLayout,
  InlineRow,
  LargeTouchStepper,
  MenuFilterBar,
  MetricValue,
  ModalStickyFooter,
  ModifierChoiceCard,
  MutedText,
  PageContainer,
  PaymentReceiptDialog,
  PosActionPair,
  PosBillItemsList,
  PosDishTile,
  PosDraftLineRow,
  PosFullWidthAction,
  PosPaymentMethodTabs,
  PosQuickCashRow,
  PosTableSwitcherBar,
  type PosTableTab,
  QrDisplayModal,
  SpaciousCustomDialogContent,
  SplitPane,
  SplitPaneMain,
  SplitPaneSide,
  Stack,
  VoucherInputRow,
  VoucherQuickPickBar,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type CartItem,
  type MenuItem,
  PERMISSIONS,
} from "@/src/types/restaurant";
import {
  formatTimeShort,
  formatVnd,
  getPaymentStatusLabel,
} from "@/src/utils/formatters";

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
  const sepayTimerRef = useRef<number | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<ReceiptTarget | null>(
    null,
  );

  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  /** Cancels any active simulated SePay webhook polling timer. */
  function cancelSePaySimulation(): void {
    if (sepayTimerRef.current !== null) {
      window.clearTimeout(sepayTimerRef.current);
      sepayTimerRef.current = null;
    }
    setIsConfirmingSePay(false);
  }

  useEffect(() => {
    return () => {
      if (sepayTimerRef.current !== null) {
        window.clearTimeout(sepayTimerRef.current);
      }
    };
  }, []);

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

  const consolidatedItems = useMemo(() => {
    const map = new Map<string, ConsolidatedBillItem>();
    for (const ord of sessionOrders) {
      for (const line of ord.lines) {
        const key = `${line.name}::${line.modifierName}::${line.unitPrice}`;
        const prev = map.get(key);
        if (prev) {
          map.set(key, {
            ...prev,
            quantity: prev.quantity + line.quantity,
            lineTotal: prev.lineTotal + line.unitPrice * line.quantity,
          });
        } else {
          map.set(key, {
            name: line.name,
            modifierName: line.modifierName,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [sessionOrders]);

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
    const tblUnpaidTotal = t.activeSessionId
      ? state.orders
          .filter(
            (o) =>
              o.sessionId === t.activeSessionId &&
              o.status !== "CANCELLED" &&
              o.paymentStatus === "UNPAID",
          )
          .reduce((sum, o) => sum + o.finalTotal, 0)
      : 0;

    return {
      id: t.id,
      tableNumber: t.tableNumber,
      areaName: t.areaName,
      billState: tblUnpaidTotal > 0 ? "UNPAID" : "EMPTY",
      billTotalText: formatVnd(tblUnpaidTotal),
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
    cancelSePaySimulation();
    setQrOpen(false);
    refreshState();
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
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

  /** Simulates SePay webhook bank-transfer confirmation with double-tap guard. */
  function handleSimulateSePayWebhook(): void {
    if (isConfirmingSePay || !sessionId) {
      return;
    }
    setIsConfirmingSePay(true);
    sepayTimerRef.current = window.setTimeout(() => {
      sepayTimerRef.current = null;
      handleBatchPay("PAID_ONLINE");
    }, 900);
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

  const receiptOrders = useMemo(
    () =>
      receiptTarget
        ? state.orders.filter(
            (o) =>
              o.sessionId === receiptTarget.sessionId &&
              o.status !== "CANCELLED" &&
              o.paymentStatus !== "UNPAID",
          )
        : [],
    [receiptTarget, state.orders],
  );

  const receiptItems = useMemo(() => {
    const map = new Map<string, ConsolidatedBillItem>();
    for (const ord of receiptOrders) {
      for (const line of ord.lines) {
        const key = `${line.name}::${line.modifierName}::${line.unitPrice}`;
        const prev = map.get(key);
        if (prev) {
          map.set(key, {
            ...prev,
            quantity: prev.quantity + line.quantity,
            lineTotal: prev.lineTotal + line.unitPrice * line.quantity,
          });
        } else {
          map.set(key, {
            name: line.name,
            modifierName: line.modifierName,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal: line.unitPrice * line.quantity,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [receiptOrders]);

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
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Chọn món cho Bàn {activeTable.tableNumber}
                    </CardTitle>
                    <CardDescription>
                      Bấm + để thêm nhanh mặc định, hoặc bấm trực tiếp vào món
                      để chọn tùy chọn &amp; ghi chú bếp.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Stack gap="md">
                      <MenuFilterBar
                        stacked
                        categories={categories}
                        activeCategory={activeCategory}
                        onSelectCategory={setActiveCategory}
                        keyword={dishQuery}
                        onKeywordChange={setDishQuery}
                      />

                      {filteredDishes.length === 0 ? (
                        <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon">
                              <UtensilsCrossed />
                            </EmptyMedia>
                            <EmptyTitle>Không tìm thấy món phù hợp</EmptyTitle>
                            <EmptyDescription>
                              Thử xóa từ khóa hoặc chuyển sang danh mục Tất cả.
                            </EmptyDescription>
                          </EmptyHeader>
                        </Empty>
                      ) : (
                        <GridLayout cols={2}>
                          {filteredDishes.map((dish) => {
                            const draftQty = posDraft
                              .filter((c) => c.menuItemId === dish.id)
                              .reduce((sum, c) => sum + c.quantity, 0);
                            return (
                              <PosDishTile
                                key={dish.id}
                                name={dish.name}
                                category={dish.category}
                                priceText={formatVnd(dish.price)}
                                imageUrl={dish.imageUrl}
                                isAvailable={dish.isAvailable}
                                draftQty={draftQty}
                                readOnly={isAdminMonitor}
                                onAdd={() => handleQuickAddPos(dish)}
                                onCustomize={() => handleOpenDishDialog(dish)}
                              />
                            );
                          })}
                        </GridLayout>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </SplitPaneMain>

              <SplitPaneSide>
                <Card>
                  <CardHeader>
                    <InlineRow justify="between">
                      <CardTitle>Phiếu bàn {activeTable.tableNumber}</CardTitle>
                      {posDraft.length > 0 ? (
                        <Badge>{posDraft.length} món chưa gửi bếp</Badge>
                      ) : unpaidTotal > 0 ? (
                        <Badge>Tạm tính · {formatVnd(netUnpaidTotal)}</Badge>
                      ) : (
                        <Badge variant="secondary">Chưa gọi món</Badge>
                      )}
                    </InlineRow>
                    <CardDescription>
                      {posDraft.length > 0
                        ? "Kiểm tra món vừa chọn rồi bấm gửi xuống bếp."
                        : unpaidTotal > 0
                          ? "Hóa đơn cộng dồn tạm tính — thanh toán 1 lần cuối bữa."
                          : "Chọn món bên trái để bắt đầu lượt phục vụ bàn."}
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <Stack gap="md">
                      <PosBillItemsList items={consolidatedItems} />

                      {posDraft.length > 0 ? (
                        <>
                          <Separator />
                          <InlineRow justify="between">
                            <strong>Món mới chọn (chưa gửi bếp)</strong>
                            <Badge>{posDraft.length} món</Badge>
                          </InlineRow>
                          <Stack gap="xs">
                            {posDraft.map((item) => (
                              <PosDraftLineRow
                                key={item.lineKey}
                                name={item.name}
                                modifierName={item.modifierName}
                                quantity={item.quantity}
                                lineTotalText={formatVnd(
                                  item.unitPrice * item.quantity,
                                )}
                                onDecrease={() =>
                                  handleUpdateDraftQty(item.lineKey, -1)
                                }
                                onIncrease={() =>
                                  handleUpdateDraftQty(item.lineKey, 1)
                                }
                                onRemove={() =>
                                  handleRemoveDraftLine(item.lineKey)
                                }
                              />
                            ))}
                          </Stack>
                        </>
                      ) : unpaidTotal > 0 ? (
                        <>
                          <Separator />
                          {!isAdminMonitor ? (
                            <Stack gap="xs">
                              <Label>Mã ưu đãi / Khuyến mãi (tùy chọn)</Label>
                              <VoucherInputRow
                                value={posVoucherInput}
                                onChange={setPosVoucherInput}
                                onApply={() => handleApplyPosVoucher()}
                              />
                              <VoucherQuickPickBar
                                items={quickPickVouchers}
                                selectedCode={posVoucherCode}
                                onSelect={(code) => handleApplyPosVoucher(code)}
                              />
                              {posVoucherCode ? (
                                <InlineRow justify="between">
                                  <Badge variant="secondary">
                                    Đang áp mã: {posVoucherCode}
                                  </Badge>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    onClick={handleClearPosVoucher}
                                  >
                                    <X />
                                    Bỏ mã
                                  </Button>
                                </InlineRow>
                              ) : null}
                            </Stack>
                          ) : null}

                          {posDiscount > 0 ? (
                            <Stack gap="xs">
                              <InlineRow justify="between">
                                <MutedText>Tạm tính hóa đơn</MutedText>
                                <span>{formatVnd(unpaidTotal)}</span>
                              </InlineRow>
                              <InlineRow justify="between">
                                <MutedText>
                                  Giảm giá ({posVoucherCode})
                                </MutedText>
                                <strong>-{formatVnd(posDiscount)}</strong>
                              </InlineRow>
                            </Stack>
                          ) : null}

                          <InlineRow justify="between">
                            <strong>Tổng cần thu cuối bữa</strong>
                            <MetricValue>
                              {formatVnd(netUnpaidTotal)}
                            </MetricValue>
                          </InlineRow>

                          {hasCooking ? (
                            <MutedText>
                              Lưu ý: Còn {cookingRounds} đợt chưa bấm xuất món
                              trên KDS (vẫn chốt thanh toán bình thường).
                            </MutedText>
                          ) : null}

                          {!isAdminMonitor ? (
                            <>
                              <PosPaymentMethodTabs
                                method={payMethodTab}
                                onChange={setPayMethodTab}
                              />

                              {payMethodTab === "CASH" ? (
                                <Stack gap="xs">
                                  <Label htmlFor="cash-tender">
                                    Tiền khách đưa (VND)
                                  </Label>
                                  <Input
                                    id="cash-tender"
                                    placeholder="Nhập số tiền hoặc chọn nhanh..."
                                    value={cashTendered}
                                    onChange={(e) =>
                                      setCashTendered(e.target.value)
                                    }
                                  />
                                  <PosQuickCashRow
                                    exactAmount={netUnpaidTotal}
                                    currentValue={cashTendered}
                                    onSelectAmount={(amt) =>
                                      setCashTendered(String(amt))
                                    }
                                  />
                                  {parsedCash > 0 &&
                                  parsedCash < netUnpaidTotal ? (
                                    <InlineRow justify="between">
                                      <MutedText>
                                        Tiền khách đưa còn thiếu
                                      </MutedText>
                                      <MetricValue>
                                        {formatVnd(netUnpaidTotal - parsedCash)}
                                      </MetricValue>
                                    </InlineRow>
                                  ) : null}
                                  {parsedCash >= netUnpaidTotal &&
                                  parsedCash > 0 ? (
                                    <InlineRow justify="between">
                                      <MutedText>
                                        Tiền thối lại cho khách
                                      </MutedText>
                                      <MetricValue>
                                        {formatVnd(changeAmount)}
                                      </MetricValue>
                                    </InlineRow>
                                  ) : null}
                                </Stack>
                              ) : (
                                <MutedText>
                                  Mở mã QR ngân hàng kèm trạng thái chờ xác nhận
                                  tự động từ SePay cho khách quét.
                                </MutedText>
                              )}
                            </>
                          ) : null}
                        </>
                      ) : null}
                    </Stack>
                  </CardContent>

                  {!isAdminMonitor ? (
                    <CardFooter>
                      {posDraft.length > 0 ? (
                        <Stack gap="sm">
                          <InlineRow justify="between">
                            <MutedText>Tạm tính đợt gọi thêm</MutedText>
                            <MetricValue>{formatVnd(draftTotal)}</MetricValue>
                          </InlineRow>
                          <PosActionPair>
                            <Button
                              size="lg"
                              variant="outline"
                              onClick={() => setPosDraft([])}
                            >
                              Hủy nháp
                            </Button>
                            <Button size="lg" onClick={handleSendPosDraft}>
                              Gửi bếp ({posDraft.length} món)
                            </Button>
                          </PosActionPair>
                        </Stack>
                      ) : unpaidTotal > 0 ? (
                        <PosFullWidthAction>
                          {payMethodTab === "CASH" ? (
                            <Button
                              size="lg"
                              onClick={() => handleBatchPay("PAID_CASH")}
                            >
                              <Banknote />
                              Thu tiền mặt · {formatVnd(netUnpaidTotal)}
                            </Button>
                          ) : (
                            <Button size="lg" onClick={() => setQrOpen(true)}>
                              <QrCode />
                              Hiện mã QR chuyển khoản ·{" "}
                              {formatVnd(netUnpaidTotal)}
                            </Button>
                          )}
                        </PosFullWidthAction>
                      ) : (
                        <PosFullWidthAction>
                          <Button size="lg" onClick={handleCloseSession}>
                            <DoorClosed />
                            Hủy mở bàn · Trả bàn trống
                          </Button>
                        </PosFullWidthAction>
                      )}
                    </CardFooter>
                  ) : null}
                </Card>
              </SplitPaneSide>
            </SplitPane>
          )}
        </Stack>
      </PageContainer>

      <Dialog
        open={pickingDish !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPickingDish(null);
          }
        }}
      >
        <SpaciousCustomDialogContent>
          <DialogHeader>
            <DialogTitle>{pickingDish?.name}</DialogTitle>
            <DialogDescription>{pickingDish?.description}</DialogDescription>
          </DialogHeader>
          <Stack gap="md">
            <Stack gap="xs">
              <Label>Tùy chọn định lượng / Hương vị</Label>
              <Stack gap="xs">
                {pickingDish?.modifiers.map((mod) => (
                  <ModifierChoiceCard
                    key={mod.id}
                    name={mod.name}
                    priceDeltaText={
                      mod.additionalPrice === 0
                        ? ""
                        : `${mod.additionalPrice > 0 ? "+" : ""}` +
                          formatVnd(mod.additionalPrice)
                    }
                    isSelected={selectedModId === mod.id}
                    onClick={() => setSelectedModId(mod.id)}
                  />
                ))}
              </Stack>
            </Stack>

            <InlineRow justify="between">
              <Label>Số lượng phần ăn</Label>
              <LargeTouchStepper
                value={dishQty}
                onDecrease={() => setDishQty((q) => Math.max(1, q - 1))}
                onIncrease={() => setDishQty((q) => q + 1)}
              />
            </InlineRow>

            <Stack gap="xs">
              <Label htmlFor="pos-dish-note">Ghi chú cho bếp (tùy chọn)</Label>
              <Textarea
                id="pos-dish-note"
                placeholder="Nhập ghi chú chế biến cho bếp..."
                value={dishNote}
                onChange={(e) => setDishNote(e.target.value)}
              />
            </Stack>
          </Stack>
          <ModalStickyFooter
            primaryText={`Thêm vào phiếu · ${formatVnd(pickingTotalPrice)}`}
            onPrimaryClick={handleConfirmCustomizeDish}
            onCancelClick={() => setPickingDish(null)}
          />
        </SpaciousCustomDialogContent>
      </Dialog>

      <QrDisplayModal
        open={qrOpen}
        onOpenChange={(open) => {
          if (!open) {
            cancelSePaySimulation();
            setQrOpen(false);
          }
        }}
        branchName={activeBranchName}
        tableNumber={activeTable?.tableNumber ?? ""}
        qrValue={
          activeTable
            ? `SEPAY://VIETINBANK/102874639201/${netUnpaidTotal}/` +
              `BAN${activeTable.tableNumber}`
            : ""
        }
        amountText={formatVnd(netUnpaidTotal)}
        guideText="Quét mã ngân hàng để thanh toán hóa đơn"
        waitingText={
          isConfirmingSePay
            ? "Đang đối soát giao dịch từ SePay..."
            : "Đang chờ SePay xác nhận chuyển khoản..."
        }
        actions={
          <>
            <Button
              variant="outline"
              disabled={isConfirmingSePay}
              onClick={() => {
                cancelSePaySimulation();
                setQrOpen(false);
              }}
            >
              Hủy
            </Button>
            <Button
              disabled={isConfirmingSePay}
              onClick={handleSimulateSePayWebhook}
            >
              {isConfirmingSePay
                ? "Đang xác nhận..."
                : "Mô phỏng SePay báo nhận tiền"}
            </Button>
          </>
        }
      />

      <PaymentReceiptDialog
        open={receiptTarget !== null && receiptOrders.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setReceiptTarget(null);
          }
        }}
        receiptId={receiptTarget?.receiptId ?? ""}
        branchName={receiptBranchName}
        tableNumber={latestPaidOrder?.tableNumber ?? ""}
        paidAtLabel={
          latestPaidOrder ? formatTimeShort(latestPaidOrder.createdAt) : ""
        }
        paymentMethodLabel={
          latestPaidOrder
            ? getPaymentStatusLabel(latestPaidOrder.paymentStatus)
            : ""
        }
        roundCount={receiptOrders.length}
        items={receiptItems}
        subtotalVnd={formatVnd(receiptSubtotal)}
        discountVnd={
          receiptDiscount > 0 ? formatVnd(receiptDiscount) : undefined
        }
        voucherCode={
          receiptVoucherCodes.length > 0 ? receiptVoucherCodes.join(", ") : null
        }
        finalTotalVnd={formatVnd(receiptFinalTotal)}
        onPrint={() => {
          window.print();
          toast.info("Đã gửi lệnh in biên nhận.");
        }}
      />
    </BackofficeLayout>
  );
}

export default PosPage;
