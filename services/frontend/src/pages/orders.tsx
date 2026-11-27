import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyContent,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { CustomerLayout } from "@/components/layout/CustomerLayout";
import {
  CheckoutPaymentSection,
  InlineRow,
  MetricValue,
  MutedText,
  PageContainer,
  PreparationNoteText,
  RestaurantRatingSection,
  ServiceRequestDialog,
  SessionBillCard,
  SpaciousVoucherDialogContent,
  Stack,
  StepTracker,
  SurfaceBox,
  TipSelectorGroup,
  UnifiedCheckoutExperienceCard,
  VoucherInputRow,
  VoucherTicketCard,
} from "@/components/layout/LayoutPrimitives";
import type { ConsolidatedBillItem } from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { formatTimeShort, formatVnd } from "@/src/utils/formatters";

/**
 * Customer order tracking and checkout screen:
 *
 * - Live kitchen ticket progression per round.
 * - Consolidated table session bill with session-level vouchers.
 * - Full-page checkout screen with 1-5 star restaurant rating & tip selector.
 * - Completion lock enforcing payment before freeing table for new guests.
 */
function OrdersPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { state, activeQrToken, clearActiveQrToken, refreshState } =
    useRestaurant();

  const [isCheckoutView, setIsCheckoutView] = useState<boolean>(false);
  const [sessionVoucherCode, setSessionVoucherCode] = useState<string | null>(
    null,
  );
  const [voucherModalOpen, setVoucherModalOpen] = useState<boolean>(false);
  const [voucherInput, setVoucherInput] = useState<string>("");

  const [rating, setRating] = useState<number>(5);
  const [feedback, setFeedback] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<"QR" | "CASH">("QR");
  const [serviceCallOpen, setServiceCallOpen] = useState<boolean>(false);

  const [resolvedSession, setResolvedSession] =
    useState<
      typeof restaurantService.resolveSessionByQrToken extends (
        ...args: any[]
      ) => Promise<infer R>
        ? R
        : never | null
    >(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchSession() {
      if (activeQrToken.trim().length === 0) {
        setResolvedSession(null);
        return;
      }
      const result =
        await restaurantService.resolveSessionByQrToken(activeQrToken);
      if (!cancelled) {
        setResolvedSession(result);
      }
    }
    fetchSession();
    return () => {
      cancelled = true;
    };
  }, [activeQrToken]);

  const activeTable = resolvedSession?.table;
  const activeSessionId = resolvedSession?.session.id ?? null;

  const sessionOrders = activeSessionId
    ? state.orders.filter((o) => o.sessionId === activeSessionId)
    : [];

  const activeOrders = sessionOrders.filter((o) => o.status !== "CANCELLED");

  const consolidatedItems = useMemo(() => {
    const map = new Map<string, ConsolidatedBillItem>();
    for (const ord of activeOrders) {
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
  }, [activeOrders]);

  const sessionSubtotal = consolidatedItems.reduce(
    (sum, item) => sum + item.lineTotal,
    0,
  );

  const voucherEval = restaurantService.evaluateVoucher(
    state.vouchers,
    sessionVoucherCode,
    sessionSubtotal,
    activeTable?.branchId,
  );
  const sessionDiscount = voucherEval.discountAmount;
  const sessionTotal = Math.max(0, sessionSubtotal - sessionDiscount);
  const totalWithTip = sessionTotal + selectedTip;

  const qrPayload =
    `SEPAY://VIETINBANK/102874639201/${totalWithTip}/` +
    `BAN${activeTable?.tableNumber ?? "01"}`;

  const isSessionPaid =
    activeOrders.length > 0 &&
    activeOrders.every((o) => o.paymentStatus !== "UNPAID");

  const todayYmd = new Date().toISOString().slice(0, 10);
  const activeVouchers = state.vouchers.filter(
    (v) =>
      v.isActive &&
      v.isPublic !== false &&
      (!v.validFrom || todayYmd >= v.validFrom) &&
      todayYmd <= v.validUntil &&
      (!v.branchId || !activeTable || v.branchId === activeTable.branchId) &&
      v.heldCount + v.consumedCount < v.usageLimit,
  );

  /** Cancels an unconfirmed pending order round and frees held stock. */
  async function handleCancelOrder(orderId: string): Promise<void> {
    const res = await restaurantService.cancelOrder(orderId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Applies typed or chosen voucher code to active table session. */
  async function handleApplyVoucher(codeToApply: string): Promise<void> {
    const evalRes = restaurantService.evaluateVoucher(
      state.vouchers,
      codeToApply,
      sessionSubtotal,
      activeTable?.branchId,
    );
    if (!evalRes.ok) {
      toast.error(evalRes.message);
      return;
    }
    setSessionVoucherCode(evalRes.appliedCode);
    setVoucherInput(evalRes.appliedCode ?? "");
    toast.success(`Đã áp dụng mã ưu đãi ${evalRes.appliedCode}!`);
  }

  /** Pays all orders for this dining table session via online QR. */
  async function handleConfirmSessionPayment(): Promise<void> {
    if (!activeSessionId) {
      return;
    }
    const res = await restaurantService.paySessionOrders(
      activeSessionId,
      "PAID_ONLINE",
      sessionVoucherCode,
    );
    refreshState();
    if (res.ok) {
      toast.success(
        `Thanh toán ${formatVnd(totalWithTip)} thành công qua SePay VietQR!`,
      );
    } else {
      toast.error(res.message);
    }
  }

  /** Calls service staff to handle cash payment at table or front desk. */
  async function handleRequestCashPayment(): Promise<void> {
    if (!activeTable) {
      return;
    }
    const tipMsg =
      selectedTip > 0 ? ` (kèm tip ${formatVnd(selectedTip)})` : "";
    const res = await restaurantService.createServiceCall(
      activeTable.branchId,
      activeTable.tableNumber,
      `Yêu cầu thanh toán tiền mặt tại bàn${tipMsg}`,
    );
    refreshState();
    if (res.ok) {
      toast.success("Đã báo nhân viên phục vụ mang hóa đơn đến bàn!");
    } else {
      toast.error(res.message);
    }
  }

  /** Completes dining session, frees table, and releases device session. */
  async function handleFinishTableSession(): Promise<void> {
    if (!activeTable) {
      return;
    }
    if (rating > 0 || feedback.trim().length > 0 || selectedTags.length > 0) {
      await restaurantService.submitCustomerReview({
        branchId: activeTable.branchId,
        tableNumber: activeTable.tableNumber,
        rating: rating > 0 ? rating : 5,
        topic: selectedTags[0] ?? "Trải nghiệm chung",
        comment: feedback,
      });
    }
    const res = await restaurantService.closeTableSession(activeTable.id);
    if (res.ok) {
      clearActiveQrToken();
      refreshState();
      toast.success("Đã hoàn tất bữa ăn và đóng phiên bàn thành công!");
      navigate("/");
    } else {
      refreshState();
      toast.error(res.message);
    }
  }

  /** Toggles compliment tag selection. */
  function handleToggleTag(tag: string): void {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  if (!resolvedSession || !activeTable) {
    return (
      <CustomerLayout mode="standard" isSeated={false}>
        <PageContainer size="spacious">
          <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UtensilsCrossed />
              </EmptyMedia>
              <EmptyTitle>Chưa kết nối bàn ăn</EmptyTitle>
              <EmptyDescription>
                Vui lòng quét mã QR tại bàn do nhân viên cung cấp để xem đơn
                hàng và thanh toán.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="lg" onClick={() => navigate("/menu")}>
                Xem thực đơn tham khảo
              </Button>
            </EmptyContent>
          </Empty>
        </PageContainer>
      </CustomerLayout>
    );
  }

  if (isCheckoutView) {
    return (
      <CustomerLayout
        mode="table-focus"
        focusTitle={
          activeTable
            ? `Thanh toán & Đánh giá · Bàn ${activeTable.tableNumber}`
            : "Thanh toán & Đánh giá"
        }
        onBack={!isSessionPaid ? () => setIsCheckoutView(false) : undefined}
      >
        <PageContainer size="spacious">
          <UnifiedCheckoutExperienceCard
            paymentSection={
              <CheckoutPaymentSection
                tableNumber={activeTable?.tableNumber ?? "---"}
                sessionId={activeSessionId ?? "---"}
                subtotalText={formatVnd(sessionSubtotal)}
                discountText={
                  sessionDiscount > 0 ? formatVnd(sessionDiscount) : undefined
                }
                voucherCode={sessionVoucherCode}
                tipText={selectedTip > 0 ? formatVnd(selectedTip) : undefined}
                totalAmountText={formatVnd(totalWithTip)}
                qrPayload={qrPayload}
                isPaid={isSessionPaid}
                paymentMethod={paymentMethod}
                tipSelector={
                  <TipSelectorGroup
                    selectedTip={selectedTip}
                    onSelectTip={setSelectedTip}
                  />
                }
                onMethodChange={setPaymentMethod}
                onConfirmPayment={handleConfirmSessionPayment}
                onRequestCash={handleRequestCashPayment}
                onFinishSession={handleFinishTableSession}
                onBack={() => setIsCheckoutView(false)}
              />
            }
            ratingSection={
              <RestaurantRatingSection
                rating={rating}
                onRatingChange={setRating}
                feedback={feedback}
                onFeedbackChange={setFeedback}
                selectedTags={selectedTags}
                onToggleTag={handleToggleTag}
              />
            }
          />
        </PageContainer>
      </CustomerLayout>
    );
  }

  const ordersBadgeTitle = `Bàn ${activeTable.tableNumber}`;

  return (
    <CustomerLayout
      mode="standard"
      isSeated
      onCallService={() => setServiceCallOpen(true)}
      tableBadgeText={ordersBadgeTitle}
    >
      <PageContainer size="spacious">
        {sessionOrders.length === 0 ? (
          <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <UtensilsCrossed />
              </EmptyMedia>
              <EmptyTitle>Bàn chưa có đơn gọi món nào</EmptyTitle>
              <EmptyDescription>
                Hãy mở thực đơn Lẩu À la carte để chọn món cho bàn.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => navigate("/menu")}>Vào Thực đơn</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Stack gap="lg">
            <SessionBillCard
              tableNumber={activeTable?.tableNumber ?? "---"}
              sessionId={activeSessionId ?? "---"}
              items={consolidatedItems}
              subtotalText={formatVnd(sessionSubtotal)}
              discountText={
                sessionDiscount > 0 ? formatVnd(sessionDiscount) : undefined
              }
              voucherCode={sessionVoucherCode}
              totalText={formatVnd(sessionTotal)}
              isPaid={isSessionPaid}
              onSelectVoucher={() => setVoucherModalOpen(true)}
              onCheckout={() => setIsCheckoutView(true)}
            />

            <Stack gap="xs">
              <MutedText>
                Tiến độ từng phiếu gửi bếp ({sessionOrders.length} lượt gửi):
              </MutedText>

              <Stack gap="md">
                {sessionOrders.map((order) => (
                  <Card key={order.id}>
                    <CardHeader>
                      <InlineRow justify="between">
                        <CardTitle>#{order.id}</CardTitle>
                        <Badge variant="outline">
                          {formatTimeShort(order.createdAt)}
                        </Badge>
                      </InlineRow>
                    </CardHeader>

                    <CardContent>
                      <Stack gap="md">
                        <StepTracker status={order.status} />
                        <SurfaceBox>
                          <Stack gap="xs">
                            {order.lines.map((line, idx) => (
                              <InlineRow key={idx} justify="between">
                                <span>
                                  {line.quantity}x {line.name} (
                                  {line.modifierName})
                                  {line.note && line.note.length > 0 ? (
                                    <PreparationNoteText note={line.note} />
                                  ) : null}
                                </span>
                                <MetricValue>
                                  {formatVnd(line.unitPrice * line.quantity)}
                                </MetricValue>
                              </InlineRow>
                            ))}
                            <Separator />
                            <InlineRow justify="between">
                              <strong>Thành tiền phiếu gửi</strong>
                              <MetricValue>
                                {formatVnd(order.finalTotal)}
                              </MetricValue>
                            </InlineRow>
                          </Stack>
                        </SurfaceBox>
                      </Stack>
                    </CardContent>

                    {order.status === "PENDING_KITCHEN" ? (
                      <CardFooter>
                        <InlineRow justify="end">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleCancelOrder(order.id)}
                          >
                            Hủy phiếu gửi này
                          </Button>
                        </InlineRow>
                      </CardFooter>
                    ) : null}
                  </Card>
                ))}
              </Stack>
            </Stack>
          </Stack>
        )}
      </PageContainer>

      <Dialog
        open={voucherModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setVoucherModalOpen(false);
          }
        }}
      >
        <SpaciousVoucherDialogContent>
          <DialogHeader>
            <DialogTitle>Mã ưu đãi & Khuyến mãi cho bàn</DialogTitle>
            <DialogDescription>
              Chọn hoặc nhập mã ưu đãi hợp lệ để áp dụng giảm giá cho toàn tiệc.
            </DialogDescription>
          </DialogHeader>

          <Stack gap="md">
            <VoucherInputRow
              value={voucherInput}
              onChange={setVoucherInput}
              onApply={() => {
                handleApplyVoucher(voucherInput);
                setVoucherModalOpen(false);
              }}
            />

            <Stack gap="xs">
              <Label>Danh sách ưu đãi khả dụng</Label>
              <Stack gap="xs">
                {activeVouchers.map((v) => {
                  const isEligible = sessionSubtotal >= v.minOrderAmount;
                  const discountDisplay =
                    v.discountType === "PERCENT"
                      ? `Giảm ${v.discountValue}%`
                      : `Giảm ${formatVnd(v.discountValue)}`;
                  return (
                    <VoucherTicketCard
                      key={v.code}
                      code={v.code}
                      campaignName={v.campaignName}
                      conditionText={`Áp dụng cho đơn từ ${formatVnd(v.minOrderAmount)}`}
                      discountText={discountDisplay}
                      isEligible={isEligible}
                      isSelected={sessionVoucherCode === v.code}
                      missingAmountText={
                        !isEligible
                          ? formatVnd(v.minOrderAmount - sessionSubtotal)
                          : undefined
                      }
                      onApply={() => {
                        if (sessionVoucherCode === v.code) {
                          setSessionVoucherCode(null);
                        } else {
                          handleApplyVoucher(v.code);
                        }
                      }}
                    />
                  );
                })}
              </Stack>
            </Stack>
          </Stack>

          <DialogFooter>
            <Button onClick={() => setVoucherModalOpen(false)}>
              Xác nhận dùng ưu đãi
            </Button>
          </DialogFooter>
        </SpaciousVoucherDialogContent>
      </Dialog>

      <ServiceRequestDialog
        open={serviceCallOpen}
        onOpenChange={setServiceCallOpen}
        tableNumber={activeTable?.tableNumber ?? "---"}
        onSubmit={async (req: string) => {
          if (!activeTable) {
            return;
          }
          const res = await restaurantService.createServiceCall(
            activeTable.branchId,
            activeTable.tableNumber,
            req,
          );
          if (res.ok) {
            toast.success(res.message);
            refreshState();
          } else {
            toast.error(res.message);
          }
        }}
      />
    </CustomerLayout>
  );
}

export default OrdersPage;
