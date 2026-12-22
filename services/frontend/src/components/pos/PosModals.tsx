import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  InlineRow,
  LargeTouchStepper,
  ModalStickyFooter,
  ModifierChoiceCard,
  PaymentReceiptDialog,
  QrDisplayModal,
  SpaciousCustomDialogContent,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import {
  formatTimeShort,
  formatVnd,
  getPaymentStatusLabel,
} from "@/src/utils/formatters";
import { type PosController } from "./usePosController";

/** POS dish customization, VietQR, and payment receipt dialogs. */
export function PosModals({
  ctrl,
}: {
  /** POS controller state & actions. */
  readonly ctrl: PosController;
}): React.JSX.Element {
  const {
    qrOpen,
    setQrOpen,
    qrSession,
    isConfirmingSePay,
    cancelSePaySimulation,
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
    activeTable,
    netUnpaidTotal,
    pickingTotalPrice,
    handleConfirmCustomizeDish,
    receiptOrders,
    receiptItems,
    receiptSubtotal,
    receiptDiscount,
    receiptFinalTotal,
    receiptVoucherCodes,
    latestPaidOrder,
    activeBranchName,
    receiptBranchName,
  } = ctrl;
  return (
    <>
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
            {(() => {
              const visibleMods = (pickingDish?.modifiers ?? []).filter(
                (m) => !(m.name === "Tiêu chuẩn" && m.additionalPrice === 0),
              );
              if (visibleMods.length === 0) {
                return null;
              }
              return (
                <Stack gap="xs">
                  <Label>Tùy chọn thêm</Label>
                  <Stack gap="xs">
                    {visibleMods.map((mod) => (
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
                        onClick={() =>
                          setSelectedModId(
                            selectedModId === mod.id ? "" : mod.id,
                          )
                        }
                      />
                    ))}
                  </Stack>
                </Stack>
              );
            })()}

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
        qrValue=""
        qrImageUrl={qrSession?.qrUrl}
        amountText={formatVnd(netUnpaidTotal)}
        guideText="Quét mã ngân hàng VietQR để thanh toán"
        isConfirming={isConfirmingSePay}
        actions={null}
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
          receiptTarget?.paymentStatus
            ? getPaymentStatusLabel(receiptTarget.paymentStatus)
            : latestPaidOrder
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
    </>
  );
}
