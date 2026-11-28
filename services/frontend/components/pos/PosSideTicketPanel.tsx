import { Banknote, DoorClosed, QrCode, X } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  type ConsolidatedBillItem,
  InlineRow,
  MetricValue,
  MutedText,
  PosActionPair,
  PosBillItemsList,
  PosDraftLineRow,
  PosFullWidthAction,
  PosPaymentMethodTabs,
  PosQuickCashRow,
  Stack,
  VoucherInputRow,
  VoucherQuickPickBar,
  type VoucherQuickPickItem,
} from "@/components/layout/LayoutPrimitives";
import type { CartItem } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Props for PosSideTicketPanel. */
export interface PosSideTicketPanelProps {
  /** Active dining table number. */
  readonly tableNumber: string;
  /** True when viewed in Admin read-only monitoring mode. */
  readonly isAdminMonitor: boolean;
  /** Consolidated served/ordered items for this table session. */
  readonly consolidatedItems: readonly ConsolidatedBillItem[];
  /** Pending draft items not yet sent to kitchen. */
  readonly posDraft: readonly CartItem[];
  /** Unpaid food subtotal before voucher. */
  readonly unpaidTotal: number;
  /** Voucher discount amount in VND. */
  readonly posDiscount: number;
  /** Net unpaid total after voucher. */
  readonly netUnpaidTotal: number;
  /** Subtotal of unsent POS draft lines. */
  readonly draftTotal: number;
  /** Count of kitchen rounds still cooking. */
  readonly cookingRounds: number;
  /** Voucher input text. */
  readonly posVoucherInput: string;
  /** Currently applied voucher code or null. */
  readonly posVoucherCode: string | null;
  /** Quick-pick public branch vouchers. */
  readonly quickPickVouchers: readonly VoucherQuickPickItem[];
  /** Selected payment tab. */
  readonly payMethodTab: "CASH" | "QR";
  /** Cash tendered input text. */
  readonly cashTendered: string;
  /** Parsed numeric cash tendered. */
  readonly parsedCash: number;
  /** Computed customer change amount. */
  readonly changeAmount: number;
  /** Updates voucher input text. */
  readonly onVoucherInputChange: (val: string) => void;
  /** Applies typed or quick-picked voucher code. */
  readonly onApplyVoucher: (overrideCode?: string) => void;
  /** Clears applied voucher code. */
  readonly onClearVoucher: () => void;
  /** Adjusts draft line qty. */
  readonly onUpdateDraftQty: (lineKey: string, delta: number) => void;
  /** Removes draft line. */
  readonly onRemoveDraftLine: (lineKey: string) => void;
  /** Discards all unsent draft lines. */
  readonly onDiscardDraft: () => void;
  /** Sends draft lines to kitchen. */
  readonly onSendDraft: () => void;
  /** Switches payment method tab. */
  readonly onPayMethodChange: (method: "CASH" | "QR") => void;
  /** Updates cash tendered text. */
  readonly onCashTenderedChange: (val: string) => void;
  /** Executes cash settlement and closes session. */
  readonly onPayCash: () => void;
  /** Opens SePay VietQR display modal. */
  readonly onOpenQr: () => void;
  /** Closes empty table session. */
  readonly onCloseSession: () => void;
}

/** Right-side POS table ticket, voucher, and checkout settlement card. */
export function PosSideTicketPanel({
  tableNumber,
  isAdminMonitor,
  consolidatedItems,
  posDraft,
  unpaidTotal,
  posDiscount,
  netUnpaidTotal,
  draftTotal,
  cookingRounds,
  posVoucherInput,
  posVoucherCode,
  quickPickVouchers,
  payMethodTab,
  cashTendered,
  parsedCash,
  changeAmount,
  onVoucherInputChange,
  onApplyVoucher,
  onClearVoucher,
  onUpdateDraftQty,
  onRemoveDraftLine,
  onDiscardDraft,
  onSendDraft,
  onPayMethodChange,
  onCashTenderedChange,
  onPayCash,
  onOpenQr,
  onCloseSession,
}: PosSideTicketPanelProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <InlineRow justify="between">
          <CardTitle>Phiếu bàn {tableNumber}</CardTitle>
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
                    lineTotalText={formatVnd(item.unitPrice * item.quantity)}
                    onDecrease={() => onUpdateDraftQty(item.lineKey, -1)}
                    onIncrease={() => onUpdateDraftQty(item.lineKey, 1)}
                    onRemove={() => onRemoveDraftLine(item.lineKey)}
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
                    onChange={onVoucherInputChange}
                    onApply={() => onApplyVoucher()}
                  />
                  <VoucherQuickPickBar
                    items={quickPickVouchers}
                    selectedCode={posVoucherCode}
                    onSelect={(code) => onApplyVoucher(code)}
                  />
                  {posVoucherCode ? (
                    <InlineRow justify="between">
                      <Badge variant="secondary">
                        Đang áp mã: {posVoucherCode}
                      </Badge>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={onClearVoucher}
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
                    <MutedText>Giảm giá ({posVoucherCode})</MutedText>
                    <strong>-{formatVnd(posDiscount)}</strong>
                  </InlineRow>
                </Stack>
              ) : null}

              <InlineRow justify="between">
                <strong>Tổng cần thu cuối bữa</strong>
                <MetricValue>{formatVnd(netUnpaidTotal)}</MetricValue>
              </InlineRow>

              {cookingRounds > 0 ? (
                <MutedText>
                  Lưu ý: Còn {cookingRounds} đợt chưa bấm xuất món trên KDS (vẫn
                  chốt thanh toán bình thường).
                </MutedText>
              ) : null}

              {!isAdminMonitor ? (
                <>
                  <PosPaymentMethodTabs
                    method={payMethodTab}
                    onChange={onPayMethodChange}
                  />

                  {payMethodTab === "CASH" ? (
                    <Stack gap="xs">
                      <Label htmlFor="cash-tender">Tiền khách đưa (VND)</Label>
                      <Input
                        id="cash-tender"
                        placeholder="Nhập số tiền hoặc chọn nhanh..."
                        value={cashTendered}
                        onChange={(e) => onCashTenderedChange(e.target.value)}
                      />
                      <PosQuickCashRow
                        exactAmount={netUnpaidTotal}
                        currentValue={cashTendered}
                        onSelectAmount={(amt) =>
                          onCashTenderedChange(String(amt))
                        }
                      />
                      {parsedCash > 0 && parsedCash < netUnpaidTotal ? (
                        <InlineRow justify="between">
                          <MutedText>Tiền khách đưa còn thiếu</MutedText>
                          <MetricValue>
                            {formatVnd(netUnpaidTotal - parsedCash)}
                          </MetricValue>
                        </InlineRow>
                      ) : null}
                      {parsedCash >= netUnpaidTotal && parsedCash > 0 ? (
                        <InlineRow justify="between">
                          <MutedText>Tiền thối lại cho khách</MutedText>
                          <MetricValue>{formatVnd(changeAmount)}</MetricValue>
                        </InlineRow>
                      ) : null}
                    </Stack>
                  ) : (
                    <MutedText>
                      Mở mã QR ngân hàng kèm trạng thái chờ xác nhận tự động từ
                      SePay cho khách quét.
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
                <Button size="lg" variant="outline" onClick={onDiscardDraft}>
                  Hủy nháp
                </Button>
                <Button size="lg" onClick={onSendDraft}>
                  Gửi bếp ({posDraft.length} món)
                </Button>
              </PosActionPair>
            </Stack>
          ) : unpaidTotal > 0 ? (
            <PosFullWidthAction>
              {payMethodTab === "CASH" ? (
                <Button size="lg" onClick={onPayCash}>
                  <Banknote />
                  Thu tiền mặt · {formatVnd(netUnpaidTotal)}
                </Button>
              ) : (
                <Button size="lg" onClick={onOpenQr}>
                  <QrCode />
                  Hiện mã QR chuyển khoản · {formatVnd(netUnpaidTotal)}
                </Button>
              )}
            </PosFullWidthAction>
          ) : (
            <PosFullWidthAction>
              <Button size="lg" onClick={onCloseSession}>
                <DoorClosed />
                Hủy mở bàn · Trả bàn trống
              </Button>
            </PosFullWidthAction>
          )}
        </CardFooter>
      ) : null}
    </Card>
  );
}
