import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CenteredFormDialog,
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import type { Branch } from "@/src/types/restaurant";

/** Props for PromotionVoucherDialog. */
export interface PromotionVoucherDialogProps {
  /** Controls dialog visibility. */
  readonly open: boolean;
  /** Open state toggle handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Existing voucher code when editing, undefined when creating. */
  readonly editingCode?: string;
  /** Available restaurant branches. */
  readonly branches: readonly Branch[];
  /** Voucher code buffer. */
  readonly code: string;
  /** Campaign name buffer. */
  readonly campaignName: string;
  /** Branch scope id or ALL. */
  readonly branchScope: string;
  /** Public or private distribution mode. */
  readonly visibilityMode: "PUBLIC" | "PRIVATE";
  /** Discount mode PERCENT or FIXED. */
  readonly discountType: "PERCENT" | "FIXED";
  /** Discount value buffer. */
  readonly discountValue: string;
  /** Max VND discount cap buffer. */
  readonly maxDiscount: string;
  /** Minimum order subtotal buffer. */
  readonly minOrder: string;
  /** Usage limit buffer. */
  readonly usageLimit: string;
  /** Validity start YYYY-MM-DD. */
  readonly validFrom: string;
  /** Validity end YYYY-MM-DD. */
  readonly validUntil: string;
  /** Inline field error map. */
  readonly fieldErrors: ReadonlyMap<string, string>;
  /** Clears an inline field error by key. */
  readonly onClearFieldError: (key: string) => void;
  /** Updates voucher code. */
  readonly onCodeChange: (val: string) => void;
  /** Updates campaign name. */
  readonly onCampaignNameChange: (val: string) => void;
  /** Updates branch scope. */
  readonly onBranchScopeChange: (val: string) => void;
  /** Updates visibility mode. */
  readonly onVisibilityModeChange: (val: "PUBLIC" | "PRIVATE") => void;
  /** Updates discount type. */
  readonly onDiscountTypeChange: (val: "PERCENT" | "FIXED") => void;
  /** Updates discount value. */
  readonly onDiscountValueChange: (val: string) => void;
  /** Updates max discount cap. */
  readonly onMaxDiscountChange: (val: string) => void;
  /** Updates minimum order subtotal. */
  readonly onMinOrderChange: (val: string) => void;
  /** Updates usage limit. */
  readonly onUsageLimitChange: (val: string) => void;
  /** Updates validFrom date. */
  readonly onValidFromChange: (val: string) => void;
  /** Updates validUntil date. */
  readonly onValidUntilChange: (val: string) => void;
  /** Persists voucher campaign. */
  readonly onSave: () => void;
}

/** Modal form creating or updating a promotional campaign / voucher. */
export function PromotionVoucherDialog({
  open,
  onOpenChange,
  editingCode,
  branches,
  code,
  campaignName,
  branchScope,
  visibilityMode,
  discountType,
  discountValue,
  maxDiscount,
  minOrder,
  usageLimit,
  validFrom,
  validUntil,
  fieldErrors,
  onClearFieldError,
  onCodeChange,
  onCampaignNameChange,
  onBranchScopeChange,
  onVisibilityModeChange,
  onDiscountTypeChange,
  onDiscountValueChange,
  onMaxDiscountChange,
  onMinOrderChange,
  onUsageLimitChange,
  onValidFromChange,
  onValidUntilChange,
  onSave,
}: PromotionVoucherDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={
        editingCode
          ? `Chỉnh sửa chiến dịch ${editingCode}`
          : "Tạo chiến dịch khuyến mãi mới"
      }
      description={
        "Cấu hình đầy đủ phạm vi chi nhánh, trần giảm tối đa và thời gian " +
        "hiệu lực."
      }
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={onSave}>
            {editingCode ? "Lưu cập nhật" : "Phát hành mã ưu đãi"}
          </Button>
        </>
      }
    >
      <Stack gap="md">
        <FormTwoColGrid>
          <Stack gap="xs">
            <Label htmlFor="v-code">Mã ưu đãi</Label>
            <Input
              id="v-code"
              aria-invalid={Boolean(fieldErrors.get("code"))}
              placeholder="Nhập mã ưu đãi..."
              value={code}
              onChange={(e) => {
                onCodeChange(e.target.value);
                onClearFieldError("code");
              }}
            />
            <FormFieldError message={fieldErrors.get("code")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="v-name">Tên chiến dịch</Label>
            <Input
              id="v-name"
              aria-invalid={Boolean(fieldErrors.get("campaignName"))}
              placeholder="Nhập tên chiến dịch..."
              value={campaignName}
              onChange={(e) => {
                onCampaignNameChange(e.target.value);
                onClearFieldError("campaignName");
              }}
            />
            <FormFieldError message={fieldErrors.get("campaignName")} />
          </Stack>
        </FormTwoColGrid>

        <FormTwoColGrid>
          <Stack gap="xs">
            <Label>Phạm vi áp dụng</Label>
            <FullWidthSelectBox>
              <Select
                value={branchScope}
                onValueChange={(val) => {
                  if (val !== null) {
                    onBranchScopeChange(val);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue>
                    {branchScope === "ALL"
                      ? "Toàn chuỗi nhà hàng"
                      : (branches.find((b) => b.id === branchScope)?.name ??
                        branchScope)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toàn chuỗi nhà hàng</SelectItem>
                  {branches.map((br) => (
                    <SelectItem key={br.id} value={br.id}>
                      {br.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
          </Stack>

          <Stack gap="xs">
            <Label>Kiểu phân phối</Label>
            <FullWidthSelectBox>
              <Select
                value={visibilityMode}
                onValueChange={(val) =>
                  onVisibilityModeChange(
                    val === "PRIVATE" ? "PRIVATE" : "PUBLIC",
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue>
                    {visibilityMode === "PUBLIC"
                      ? "Công khai (Hiện chọn nhanh)"
                      : "Mã độc quyền (Chỉ nhập tay)"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLIC">
                    Công khai (Hiện chọn nhanh)
                  </SelectItem>
                  <SelectItem value="PRIVATE">
                    Mã độc quyền (Chỉ nhập tay)
                  </SelectItem>
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
          </Stack>
        </FormTwoColGrid>

        <FormTwoColGrid>
          <Stack gap="xs">
            <Label>Kiểu giảm giá</Label>
            <FullWidthSelectBox>
              <Select
                value={discountType}
                onValueChange={(val) =>
                  onDiscountTypeChange(val === "FIXED" ? "FIXED" : "PERCENT")
                }
              >
                <SelectTrigger>
                  <SelectValue>
                    {discountType === "PERCENT"
                      ? "Theo phần trăm (%)"
                      : "Số tiền cố định (VND)"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Theo phần trăm (%)</SelectItem>
                  <SelectItem value="FIXED">Số tiền cố định (VND)</SelectItem>
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
          </Stack>

          <Stack gap="xs">
            <Label htmlFor="v-val">
              Giá trị giảm ({discountType === "PERCENT" ? "%" : "VND"})
            </Label>
            <Input
              id="v-val"
              type="number"
              min="1"
              aria-invalid={Boolean(fieldErrors.get("discountValue"))}
              placeholder="Nhập mức giảm..."
              value={discountValue}
              onChange={(e) => {
                onDiscountValueChange(e.target.value);
                onClearFieldError("discountValue");
              }}
            />
            <FormFieldError message={fieldErrors.get("discountValue")} />
          </Stack>
        </FormTwoColGrid>

        <FormTwoColGrid>
          {discountType === "PERCENT" ? (
            <Stack gap="xs">
              <Label htmlFor="v-cap">Giảm tối đa (VND)</Label>
              <Input
                id="v-cap"
                type="number"
                min="1000"
                step="1000"
                aria-invalid={Boolean(fieldErrors.get("maxDiscount"))}
                placeholder="Nhập mức trần (nếu có)..."
                value={maxDiscount}
                onChange={(e) => {
                  onMaxDiscountChange(e.target.value);
                  onClearFieldError("maxDiscount");
                }}
              />
              <FormFieldError message={fieldErrors.get("maxDiscount")} />
            </Stack>
          ) : (
            <Stack gap="xs">
              <Label htmlFor="v-lim">Giới hạn lượt sử dụng</Label>
              <Input
                id="v-lim"
                type="number"
                min="1"
                aria-invalid={Boolean(fieldErrors.get("usageLimit"))}
                placeholder="Nhập số lượt tối đa..."
                value={usageLimit}
                onChange={(e) => {
                  onUsageLimitChange(e.target.value);
                  onClearFieldError("usageLimit");
                }}
              />
              <FormFieldError message={fieldErrors.get("usageLimit")} />
            </Stack>
          )}

          <Stack gap="xs">
            <Label htmlFor="v-min">Đơn tối thiểu (VND)</Label>
            <Input
              id="v-min"
              type="number"
              min="0"
              step="1000"
              aria-invalid={Boolean(fieldErrors.get("minOrder"))}
              placeholder="Nhập giá trị đơn tối thiểu..."
              value={minOrder}
              onChange={(e) => {
                onMinOrderChange(e.target.value);
                onClearFieldError("minOrder");
              }}
            />
            <FormFieldError message={fieldErrors.get("minOrder")} />
          </Stack>
        </FormTwoColGrid>

        {discountType === "PERCENT" ? (
          <Stack gap="xs">
            <Label htmlFor="v-lim-pct">Giới hạn lượt sử dụng</Label>
            <Input
              id="v-lim-pct"
              type="number"
              min="1"
              aria-invalid={Boolean(fieldErrors.get("usageLimit"))}
              placeholder="Nhập số lượt tối đa..."
              value={usageLimit}
              onChange={(e) => {
                onUsageLimitChange(e.target.value);
                onClearFieldError("usageLimit");
              }}
            />
            <FormFieldError message={fieldErrors.get("usageLimit")} />
          </Stack>
        ) : null}

        <FormTwoColGrid>
          <Stack gap="xs">
            <Label htmlFor="v-from">Hiệu lực từ ngày</Label>
            <DatePickerField
              id="v-from"
              value={validFrom}
              invalid={Boolean(fieldErrors.get("validFrom"))}
              onChange={(next) => {
                onValidFromChange(next);
                onClearFieldError("validFrom");
              }}
            />
            <FormFieldError message={fieldErrors.get("validFrom")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="v-date">Hiệu lực đến ngày</Label>
            <DatePickerField
              id="v-date"
              value={validUntil}
              invalid={Boolean(fieldErrors.get("validUntil"))}
              onChange={(next) => {
                onValidUntilChange(next);
                onClearFieldError("validUntil");
              }}
            />
            <FormFieldError message={fieldErrors.get("validUntil")} />
          </Stack>
        </FormTwoColGrid>
      </Stack>
    </CenteredFormDialog>
  );
}
