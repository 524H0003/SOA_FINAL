import {
  Banknote,
  ChevronRight,
  DoorClosed,
  Loader2,
  QrCode,
  TicketPercent,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  EmptyState,
  GridLayout,
  InlineRow,
  MenuFilterBar,
  MetricValue,
  MutedText,
  PageContainer,
  PosActionPair,
  PosBillItemsList,
  PosDishTile,
  PosDraftLineRow,
  PosFullWidthAction,
  PosPaymentMethodTabs,
  PosQuickCashRow,
  PosTableSwitcherBar,
  SplitPane,
  SplitPaneMain,
  SplitPaneSide,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import { PosVoucherPickerDialog } from "./PosVoucherPickerDialog";
import { type PosController } from "./usePosController";

/** Main split-pane POS workspace view. */
export function PosWorkspaceView({
  ctrl,
}: {
  /** POS controller state & actions. */
  readonly ctrl: PosController;
}): React.JSX.Element {
  const [voucherOpen, setVoucherOpen] = useState<boolean>(false);
  const {
    isAdminMonitor,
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
    tipInput,
    setTipInput,
    parsedTip,
    payableTotal,
    payMethodTab,
    setPayMethodTab,
    isPaying,
    isCreatingQr,
    activeTable,
    unpaidTotal,
    paidTotal,
    hasOrdered,
    cookingRounds,
    hasCooking,
    posDiscount,
    netUnpaidTotal,
    consolidatedItems,
    categories,
    filteredDishes,
    tableTabs,
    handleOpenDishDialog,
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
  } = ctrl;
  return (
    <BackofficeLayout
      sectionTitle="Bán hàng POS"
      anyOfMask={PERMISSIONS.PAYMENT_MAN | PERMISSIONS.ORDER_CREATE}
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
                setTipInput("");
                setPayMethodTab("QR");
                setPosVoucherCode(null);
                setPosVoucherInput("");
              }}
            />
          ) : null}

          {!activeTable ? (
            <EmptyState
              title="Hiện chưa có bàn nào đang mở phiên"
              description="Vào mục Bàn ăn & Mã QR để mở phiên bàn khi khách vào quán."
            />
          ) : (
            <SplitPane>
              <SplitPaneMain>
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Chọn món cho Bàn {activeTable.tableNumber}
                    </CardTitle>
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
                        <EmptyState
                          title="Không tìm thấy món phù hợp"
                          description={
                            "Thử xóa từ khóa hoặc chuyển sang danh mục Tất cả."
                          }
                        />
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
                                onAdd={() => handleOpenDishDialog(dish)}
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
                      ) : unpaidTotal === 0 ? (
                        hasOrdered ? (
                          <Badge variant="outline">
                            Đã thanh toán · {formatVnd(paidTotal)}
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Chưa gọi món</Badge>
                        )
                      ) : null}
                    </InlineRow>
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
                            <button
                              type="button"
                              onClick={() => setVoucherOpen(true)}
                                className={
                                  "border-border hover:bg-muted/50 " +
                                  "flex w-full cursor-pointer items-center " +
                                  "justify-between rounded-lg border px-3 py-2.5 text-sm"
                                }
                            >
                              <span className="flex items-center gap-2 font-medium">
                                <TicketPercent className="size-4" />
                                Ưu đãi
                              </span>
                              <span className="text-muted-foreground flex items-center gap-1.5">
                                {posVoucherCode ? (
                                  <Badge variant="secondary">
                                    {posVoucherCode} (-{formatVnd(posDiscount)})
                                  </Badge>
                                ) : null}
                                <ChevronRight className="size-4" />
                              </span>
                            </button>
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
                            <strong>Tổng thanh toán</strong>
                            <MetricValue>
                              {formatVnd(netUnpaidTotal)}
                            </MetricValue>
                          </InlineRow>

                          {hasCooking ? (
                            <MutedText>
                              Bàn còn {cookingRounds} đơn đang xử lý trên KDS —
                              cần hoàn tất ra món trước khi thanh toán.
                            </MutedText>
                          ) : null}

                          {!isAdminMonitor ? (
                            <>
                              <PosPaymentMethodTabs
                                method={payMethodTab}
                                onChange={setPayMethodTab}
                              />

                              <Stack gap="xs">
                                <Label htmlFor="tip-amount">
                                  Tiền tip (VND) — tách riêng khỏi doanh thu
                                </Label>
                                <Input
                                  id="tip-amount"
                                  placeholder="Nhập tiền tip (không bắt buộc)..."
                                  value={tipInput}
                                  onChange={(e) => setTipInput(e.target.value)}
                                />
                                <InlineRow gap="sm">
                                  {[0, 10000, 20000, 50000].map((amt) => (
                                    <Button
                                      key={amt}
                                      size="sm"
                                      variant={
                                        parsedTip === amt
                                          ? "default"
                                          : "outline"
                                      }
                                      onClick={() => setTipInput(String(amt))}
                                    >
                                      {amt === 0 ? "Không tip" : formatVnd(amt)}
                                    </Button>
                                  ))}
                                </InlineRow>
                                {parsedTip > 0 ? (
                                  <InlineRow justify="between">
                                    <MutedText>Tổng thu (món + tip)</MutedText>
                                    <MetricValue>
                                      {formatVnd(payableTotal)}
                                    </MetricValue>
                                  </InlineRow>
                                ) : null}
                              </Stack>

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
                                    exactAmount={payableTotal}
                                    currentValue={cashTendered}
                                    onSelectAmount={(amt) =>
                                      setCashTendered(String(amt))
                                    }
                                  />
                                  {parsedCash > 0 &&
                                  parsedCash < payableTotal ? (
                                    <InlineRow justify="between">
                                      <MutedText>
                                        Tiền khách đưa còn thiếu
                                      </MutedText>
                                      <MetricValue>
                                        {formatVnd(payableTotal - parsedCash)}
                                      </MetricValue>
                                    </InlineRow>
                                  ) : null}
                                  {parsedCash >= payableTotal &&
                                  parsedCash > 0 ? (
                                    <InlineRow justify="between">
                                      <MutedText>Tiền thừa</MutedText>
                                      <MetricValue>
                                        {formatVnd(changeAmount)}
                                      </MetricValue>
                                    </InlineRow>
                                  ) : null}
                                </Stack>
                              ) : (
                                <MutedText>
                                  Mở mã QR ngân hàng kèm trạng thái xác nhận tự
                                  động cho khách quét.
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
                            <MutedText>Tạm tính món mới</MutedText>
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
                              disabled={isPaying}
                              onClick={() => void handleBatchPay("PAID_CASH")}
                            >
                              {isPaying ? (
                                <>
                                  <Loader2 className="animate-spin" />
                                  Đang xử lý thanh toán...
                                </>
                              ) : (
                                <>
                                  <Banknote />
                                  Thu tiền mặt · {formatVnd(payableTotal)}
                                </>
                              )}
                            </Button>
                          ) : (
                            <Button
                              size="lg"
                              disabled={isCreatingQr}
                              onClick={() => void handleOpenQrPayment()}
                            >
                              <QrCode />
                              {isCreatingQr
                                ? "Đang tạo mã QR..."
                                : `Hiện mã QR chuyển khoản · ` +
                                  formatVnd(payableTotal)}
                            </Button>
                          )}
                        </PosFullWidthAction>
                      ) : (
                        <PosFullWidthAction>
                          <Button size="lg" onClick={handleCloseSession}>
                            <DoorClosed />
                            {hasOrdered
                              ? "Trả bàn trống"
                              : "Hủy mở bàn · Trả bàn trống"}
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

      <PosVoucherPickerDialog
        open={voucherOpen}
        onOpenChange={setVoucherOpen}
        subtotal={unpaidTotal}
        selectedCode={posVoucherCode}
        inputValue={posVoucherInput}
        onInputChange={setPosVoucherInput}
        onApplyCode={handleApplyPosVoucher}
        onClearCode={handleClearPosVoucher}
      />
    </BackofficeLayout>
  );
}
