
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
} from "@/src/components/layout/LayoutPrimitives";

import { type PromotionsController } from "./usePromotionsController";

/** Create/edit voucher dialog bound to the promotions controller. */
export function PromotionFormDialog({
  ctrl,
}: {
  /** Promotion tab controller supplying state and handlers. */
  readonly ctrl: PromotionsController;
}): React.JSX.Element {
  const {
    state, modalOpen, setModalOpen, editingCode,
    code, setCode, campaignName, setCampaignName,
    branchScope, setBranchScope, visibilityMode, setVisibilityMode,
    discountType, setDiscountType, discountValue, setDiscountValue,
    maxDiscount, setMaxDiscount, minOrder, setMinOrder,
    usageLimit, setUsageLimit, validFrom, setValidFrom, validUntil, setValidUntil,
    fieldErrors, clearFieldError, handleSaveVoucher,
  } = ctrl;
  return (
      <CenteredFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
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
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveVoucher}>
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
                  setCode(e.target.value);
                  clearFieldError("code");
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
                  setCampaignName(e.target.value);
                  clearFieldError("campaignName");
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
                      setBranchScope(val);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {branchScope === "ALL"
                        ? "Toàn chuỗi nhà hàng"
                        : (state.branches.find((b) => b.id === branchScope)
                            ?.name ?? branchScope)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Toàn chuỗi nhà hàng</SelectItem>
                    {state.branches.map((br) => (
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
                    setVisibilityMode(val === "PRIVATE" ? "PRIVATE" : "PUBLIC")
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
                    setDiscountType(val === "FIXED" ? "FIXED" : "PERCENT")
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
                    <SelectItem value="FIXED">
                      Số tiền cố định (VND)
                    </SelectItem>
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
                  setDiscountValue(e.target.value);
                  clearFieldError("discountValue");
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
                    setMaxDiscount(e.target.value);
                    clearFieldError("maxDiscount");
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
                    setUsageLimit(e.target.value);
                    clearFieldError("usageLimit");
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
                  setMinOrder(e.target.value);
                  clearFieldError("minOrder");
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
                  setUsageLimit(e.target.value);
                  clearFieldError("usageLimit");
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
                  setValidFrom(next);
                  clearFieldError("validFrom");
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
                  setValidUntil(next);
                  clearFieldError("validUntil");
                }}
              />
              <FormFieldError message={fieldErrors.get("validUntil")} />
            </Stack>
          </FormTwoColGrid>
        </Stack>
      </CenteredFormDialog>
  );
}