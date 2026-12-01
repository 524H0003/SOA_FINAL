import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  type ConsolidatedBillItem,
  InlineRow,
  LargeTouchStepper,
  ModalStickyFooter,
  ModifierChoiceCard,
  PaymentReceiptDialog,
  QrDisplayModal,
  SpaciousCustomDialogContent,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import type { Branch, MenuItem, OrderRecord } from "@/src/types/restaurant";
import {
  formatTimeShort,
  formatVnd,
  getPaymentStatusLabel,
} from "@/src/utils/formatters";

/** Aggregated receipt calculation result for a settled dining session. */
export interface PosReceiptSummary {
  /** Paid non-cancelled order rounds for the session. */
  readonly orders: readonly OrderRecord[];
  /** Consolidated dish rows. */
  readonly items: readonly ConsolidatedBillItem[];
  /** Pre-discount subtotal in VND. */
  readonly subtotal: number;
  /** Total discount amount in VND. */
  readonly discount: number;
  /** Final paid total in VND. */
  readonly finalTotal: number;
  /** Comma-joined applied voucher codes or null. */
  readonly voucherLabel: string | null;
  /** Most recent paid order metadata. */
  readonly latestOrder?: OrderRecord;
  /** Resolved branch display name for receipt header. */
  readonly branchName: string;
}

/** Builds consolidated receipt totals and metadata for a settled session. */
export function buildPosReceiptSummary(
  sessionId: string | null,
  allOrders: readonly OrderRecord[],
  branches: readonly Branch[],
  fallbackBranchName: string,
): PosReceiptSummary {
  const orders = sessionId
    ? allOrders.filter(
        (o) =>
          o.sessionId === sessionId &&
          o.status !== "CANCELLED" &&
          o.paymentStatus !== "UNPAID",
      )
    : [];
  const items = aggregateOrderLines(orders);
  const subtotal = orders.reduce((s, o) => s + o.subtotal, 0);
  const discount = orders.reduce((s, o) => s + o.discountAmount, 0);
  const finalTotal = orders.reduce((s, o) => s + o.finalTotal, 0);
  const codes = Array.from(
    new Set(
      orders.map((o) => o.voucherCode).filter((v): v is string => v !== null),
    ),
  );
  const latestOrder = orders.at(-1);
  const branchName =
    branches.find((b) => b.id === latestOrder?.branchId)?.name ??
    fallbackBranchName;
  return {
    orders,
    items,
    subtotal,
    discount,
    finalTotal,
    voucherLabel: codes.length > 0 ? codes.join(", ") : null,
    latestOrder,
    branchName,
  };
}

/** Aggregates order lines across multiple rounds into consolidated bill rows. */
export function aggregateOrderLines(
  orders: readonly OrderRecord[],
): readonly ConsolidatedBillItem[] {
  const map = new Map<string, ConsolidatedBillItem>();
  for (const ord of orders) {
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
}

/** Props for PosModalsGroup. */
export interface PosModalsGroupProps {
  /** Dish currently open in customization dialog, or null. */
  readonly pickingDish: MenuItem | null;
  /** Selected modifier id inside customization dialog. */
  readonly selectedModId: string;
  /** Selected quantity inside customization dialog. */
  readonly dishQty: number;
  /** Kitchen note inside customization dialog. */
  readonly dishNote: string;
  /** Computed total price for customization dialog CTA. */
  readonly pickingTotalPrice: number;
  /** Closes dish customization dialog. */
  readonly onCloseCustomize: () => void;
  /** Updates selected modifier id. */
  readonly onSelectModId: (id: string) => void;
  /** Updates dish qty. */
  readonly onDishQtyChange: (qty: number) => void;
  /** Updates dish note. */
  readonly onDishNoteChange: (note: string) => void;
  /** Confirms adding customized dish to draft. */
  readonly onConfirmCustomize: () => void;
  /** Controls VietQR modal visibility. */
  readonly qrOpen: boolean;
  /** Closes VietQR modal. */
  readonly onCloseQr: () => void;
  /** Active branch name. */
  readonly activeBranchName: string;
  /** Active table number. */
  readonly activeTableNumber: string;
  /** QR value or server-returned SePay URL. */
  readonly qrValue: string;
  /** Net unpaid total in VND. */
  readonly netUnpaidTotal: number;
  /** True while creating the SePay payment attempt. */
  readonly isConfirmingSePay: boolean;
  /** Creates a SePay attempt or refreshes its current status. */
  readonly onConfirmSePay: () => void;
  /** Receipt modal open flag. */
  readonly receiptOpen: boolean;
  /** Closes receipt modal. */
  readonly onCloseReceipt: () => void;
  /** Receipt id string. */
  readonly receiptId: string;
  /** Branch name shown on receipt. */
  readonly receiptBranchName: string;
  /** Latest paid order metadata. */
  readonly latestPaidOrder?: OrderRecord;
  /** Paid orders count. */
  readonly receiptRoundCount: number;
  /** Consolidated receipt items. */
  readonly receiptItems: readonly ConsolidatedBillItem[];
  /** Receipt pre-discount subtotal. */
  readonly receiptSubtotal: number;
  /** Receipt voucher discount. */
  readonly receiptDiscount: number;
  /** Receipt applied voucher code summary. */
  readonly receiptVoucherLabel: string | null;
  /** Receipt final total. */
  readonly receiptFinalTotal: number;
  /** Print receipt handler. */
  readonly onPrintReceipt: () => void;
}

/** Combined customization, SePay VietQR, and receipt modals for PosPage. */
export function PosModalsGroup({
  pickingDish,
  selectedModId,
  dishQty,
  dishNote,
  pickingTotalPrice,
  onCloseCustomize,
  onSelectModId,
  onDishQtyChange,
  onDishNoteChange,
  onConfirmCustomize,
  qrOpen,
  onCloseQr,
  activeBranchName,
  activeTableNumber,
  qrValue,
  netUnpaidTotal,
  isConfirmingSePay,
  onConfirmSePay,
  receiptOpen,
  onCloseReceipt,
  receiptId,
  receiptBranchName,
  latestPaidOrder,
  receiptRoundCount,
  receiptItems,
  receiptSubtotal,
  receiptDiscount,
  receiptVoucherLabel,
  receiptFinalTotal,
  onPrintReceipt,
}: PosModalsGroupProps): React.JSX.Element {
  return (
    <>
      <Dialog
        open={pickingDish !== null}
        onOpenChange={(open) => {
          if (!open) {
            onCloseCustomize();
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
                    onClick={() => onSelectModId(mod.id)}
                  />
                ))}
              </Stack>
            </Stack>

            <InlineRow justify="between">
              <Label>Số lượng phần ăn</Label>
              <LargeTouchStepper
                value={dishQty}
                onDecrease={() => onDishQtyChange(Math.max(1, dishQty - 1))}
                onIncrease={() => onDishQtyChange(dishQty + 1)}
              />
            </InlineRow>

            <Stack gap="xs">
              <Label htmlFor="pos-dish-note">Ghi chú cho bếp (tùy chọn)</Label>
              <Textarea
                id="pos-dish-note"
                placeholder="Nhập ghi chú chế biến cho bếp..."
                value={dishNote}
                onChange={(e) => onDishNoteChange(e.target.value)}
              />
            </Stack>
          </Stack>
          <ModalStickyFooter
            primaryText={`Thêm vào phiếu · ${formatVnd(pickingTotalPrice)}`}
            onPrimaryClick={onConfirmCustomize}
            onCancelClick={onCloseCustomize}
          />
        </SpaciousCustomDialogContent>
      </Dialog>

      <QrDisplayModal
        open={qrOpen}
        onOpenChange={(open) => {
          if (!open) {
            onCloseQr();
          }
        }}
        branchName={activeBranchName}
        tableNumber={activeTableNumber}
        qrValue={qrValue}
        amountText={formatVnd(netUnpaidTotal)}
        guideText={
          qrValue
            ? "Quét mã bằng ứng dụng ngân hàng để thanh toán hóa đơn."
            : "Tạo yêu cầu thanh toán để nhận mã QR từ máy chủ."
        }
        waitingText={
          isConfirmingSePay
            ? "Đang tạo yêu cầu thanh toán..."
            : qrValue
              ? "Đang chờ hệ thống xác nhận giao dịch..."
              : undefined
        }
        actions={
          <>
            <Button
              variant="outline"
              disabled={isConfirmingSePay}
              onClick={onCloseQr}
            >
              Hủy
            </Button>
            <Button disabled={isConfirmingSePay} onClick={onConfirmSePay}>
              {isConfirmingSePay
                ? "Đang tạo yêu cầu..."
                : qrValue
                  ? "Kiểm tra trạng thái thanh toán"
                  : "Tạo mã QR thanh toán"}
            </Button>
          </>
        }
      />

      <PaymentReceiptDialog
        open={receiptOpen}
        onOpenChange={(open) => {
          if (!open) {
            onCloseReceipt();
          }
        }}
        receiptId={receiptId}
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
        roundCount={receiptRoundCount}
        items={receiptItems}
        subtotalVnd={formatVnd(receiptSubtotal)}
        discountVnd={
          receiptDiscount > 0 ? formatVnd(receiptDiscount) : undefined
        }
        voucherCode={receiptVoucherLabel}
        finalTotalVnd={formatVnd(receiptFinalTotal)}
        onPrint={onPrintReceipt}
      />
    </>
  );
}
