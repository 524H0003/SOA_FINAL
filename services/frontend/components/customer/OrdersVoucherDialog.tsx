import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  SpaciousVoucherDialogContent,
  Stack,
  VoucherInputRow,
  VoucherTicketCard,
} from "@/components/layout/LayoutPrimitives";
import type { Voucher } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** Props for OrdersVoucherDialog. */
export interface OrdersVoucherDialogProps {
  /** Controls modal visibility. */
  readonly open: boolean;
  /** Open state toggle handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Typed voucher input value. */
  readonly voucherInput: string;
  /** Updates voucher input buffer. */
  readonly onVoucherInputChange: (val: string) => void;
  /** Currently selected voucher code or null. */
  readonly selectedCode: string | null;
  /** Public active branch vouchers. */
  readonly activeVouchers: readonly Voucher[];
  /** Current consolidated bill subtotal. */
  readonly sessionSubtotal: number;
  /** Evaluates and applies a voucher code. */
  readonly onApplyCode: (code: string) => void;
  /** Clears currently selected voucher code. */
  readonly onClearCode: () => void;
}

/** Customer session voucher selector dialog extracted from OrdersPage. */
export function OrdersVoucherDialog({
  open,
  onOpenChange,
  voucherInput,
  onVoucherInputChange,
  selectedCode,
  activeVouchers,
  sessionSubtotal,
  onApplyCode,
  onClearCode,
}: OrdersVoucherDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
            onChange={onVoucherInputChange}
            onApply={() => {
              onApplyCode(voucherInput);
              onOpenChange(false);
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
                    isSelected={selectedCode === v.code}
                    missingAmountText={
                      !isEligible
                        ? formatVnd(v.minOrderAmount - sessionSubtotal)
                        : undefined
                    }
                    onApply={() => {
                      if (selectedCode === v.code) {
                        onClearCode();
                      } else {
                        onApplyCode(v.code);
                      }
                    }}
                  />
                );
              })}
            </Stack>
          </Stack>
        </Stack>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            Xác nhận dùng ưu đãi
          </Button>
        </DialogFooter>
      </SpaciousVoucherDialogContent>
    </Dialog>
  );
}
