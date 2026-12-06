import { Check, TicketPercent } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CenteredFormDialog,
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { formatVnd } from "@/src/utils/formatters";

/**
 * Props for PosVoucherPickerDialog component.
 */
export interface PosVoucherPickerDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly subtotal: number;
  readonly selectedCode: string | null;
  readonly inputValue: string;
  readonly onInputChange: (val: string) => void;
  readonly onApplyCode: (code?: string) => void;
  readonly onClearCode: () => void;
}

/**
 * Dialog allowing single-voucher selection or manual private code entry for a
 * table bill.
 */
export function PosVoucherPickerDialog({
  open,
  onOpenChange,
  subtotal,
  selectedCode,
  inputValue,
  onInputChange,
  onApplyCode,
  onClearCode,
}: PosVoucherPickerDialogProps): React.JSX.Element {
  const { state } = useRestaurant();
  const publicVouchers = state.vouchers.filter(
    (v) => v.isActive && v.isPublic !== false,
  );

  return (
    <CenteredFormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Chọn mã ưu đãi"
      footer={null}
    >
      <Stack gap="md">
        <div className="flex items-center gap-2">
          <Input
            placeholder="Nhập mã ưu đãi riêng..."
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
          />
          <Button
            onClick={() => {
              onApplyCode();
              onOpenChange(false);
            }}
          >
            Áp dụng
          </Button>
        </div>

        <Stack gap="xs">
          {publicVouchers.map((v) => {
            const evalRes = restaurantService.evaluateVoucher(
              state.vouchers,
              v.code,
              subtotal,
              state.activeBranchId,
            );
            const eligible = evalRes.ok && evalRes.discountAmount > 0;
            const isSelected = selectedCode === v.code;
            const shortfall = Math.max(0, v.minOrderAmount - subtotal);
            const discountText =
              v.discountType === "PERCENT"
                ? `Giảm ${v.discountValue}%`
                : `Giảm ${formatVnd(v.discountValue)}`;

            return (
              <SurfaceBox key={v.code}>
                <button
                  type="button"
                  disabled={!eligible && !isSelected}
                  onClick={() => {
                    if (isSelected) {
                      onClearCode();
                    } else if (eligible) {
                      onApplyCode(v.code);
                    }
                    onOpenChange(false);
                  }}
                  className={
                    "flex w-full items-center justify-between gap-3 text-left " +
                    (!eligible && !isSelected
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer")
                  }
                >
                  <Stack gap="xs">
                    <InlineRow>
                      <TicketPercent className="size-4" />
                      <strong>{v.code}</strong>
                      <Badge variant="outline">{discountText}</Badge>
                    </InlineRow>
                    <MutedText>
                      {eligible
                        ? `${v.campaignName} · Giảm ${formatVnd(evalRes.discountAmount)}`
                        : shortfall > 0
                          ? `Cần thêm ${formatVnd(shortfall)} để áp dụng`
                          : evalRes.message}
                    </MutedText>
                  </Stack>
                  <span
                    className={
                      "flex size-5 items-center justify-center rounded-full border " +
                      (isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border")
                    }
                  >
                    {isSelected ? <Check className="size-3.5" /> : null}
                  </span>
                </button>
              </SurfaceBox>
            );
          })}
        </Stack>
      </Stack>
    </CenteredFormDialog>
  );
}
