import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  PageContainer,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { PERMISSIONS } from "@/src/types/restaurant";

import { type PromotionsController } from "./usePromotionsController";

/** Full-screen voucher create and edit view bound to the promotions controller. */
export function PromotionFormDialog({
  ctrl,
}: {
  /** Promotion tab controller supplying state and handlers. */
  readonly ctrl: PromotionsController;
}): React.JSX.Element {
  const {
    setModalOpen,
    editingCode,
    code,
    setCode,
    campaignName,
    setCampaignName,
    visibilityMode,
    setVisibilityMode,
    discountType,
    setDiscountType,
    discountValue,
    setDiscountValue,
    maxDiscount,
    setMaxDiscount,
    minOrder,
    setMinOrder,
    usageLimit,
    setUsageLimit,
    validFrom,
    setValidFrom,
    validUntil,
    setValidUntil,
    fieldErrors,
    clearFieldError,
    handleSaveVoucher,
  } = ctrl;

  return (
    <BackofficeLayout
      sectionTitle={
        editingCode
          ? `Cập nhật mã khuyến mãi ${editingCode}`
          : "Tạo mã khuyến mãi"
      }
      requiredBit={PERMISSIONS.PROMO_MANAGE}
    >
      <PageContainer>
        <Stack gap="lg">
          <InlineRow justify="between">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              <ArrowLeft />
              Quay lại danh sách
            </Button>
            <Button onClick={handleSaveVoucher}>
              <CheckCircle2 />
              {editingCode ? "Lưu cập nhật" : "Tạo mã"}
            </Button>
          </InlineRow>

          <Card>
            <CardHeader>
              <CardTitle>
                {editingCode
                  ? `Thông tin mã ${editingCode}`
                  : "Thông tin mã khuyến mãi"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Stack gap="md">
                <FormTwoColGrid>
                  <Stack gap="xs">
                    <Label htmlFor="v-code">Mã ưu đãi</Label>
                    <Input
                      id="v-code"
                      aria-invalid={Boolean(fieldErrors.get("code"))}
                      placeholder="Ví dụ: HOTPOT20"
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        clearFieldError("code");
                      }}
                    />
                    <FormFieldError message={fieldErrors.get("code")} />
                  </Stack>
                  <Stack gap="xs">
                    <Label htmlFor="v-name">Tên chương trình</Label>
                    <Input
                      id="v-name"
                      aria-invalid={Boolean(fieldErrors.get("campaignName"))}
                      placeholder="Ví dụ: Giảm 20% khai trương"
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
                    <Label>Hiển thị cho khách hàng</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={visibilityMode}
                        onValueChange={(val) =>
                          setVisibilityMode(
                            val === "PRIVATE" ? "PRIVATE" : "PUBLIC",
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue>
                            {visibilityMode === "PUBLIC"
                              ? "Công khai trên Trang chủ"
                              : "Mã riêng tư"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PUBLIC">
                            Công khai trên Trang chủ
                          </SelectItem>
                          <SelectItem value="PRIVATE">Mã riêng tư</SelectItem>
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>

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
                              ? "Theo phần trăm"
                              : "Số tiền cố định"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PERCENT">
                            Theo phần trăm
                          </SelectItem>
                          <SelectItem value="FIXED">Số tiền cố định</SelectItem>
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>
                </FormTwoColGrid>

                <FormTwoColGrid>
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
                    <FormFieldError
                      message={fieldErrors.get("discountValue")}
                    />
                  </Stack>

                  {discountType === "PERCENT" ? (
                    <Stack gap="xs">
                      <Label htmlFor="v-cap">Giảm tối đa (VND)</Label>
                      <Input
                        id="v-cap"
                        type="number"
                        min="1000"
                        step="1000"
                        aria-invalid={Boolean(fieldErrors.get("maxDiscount"))}
                        placeholder="Nhập mức trần nếu có..."
                        value={maxDiscount}
                        onChange={(e) => {
                          setMaxDiscount(e.target.value);
                          clearFieldError("maxDiscount");
                        }}
                      />
                      <FormFieldError
                        message={fieldErrors.get("maxDiscount")}
                      />
                    </Stack>
                  ) : (
                    <Stack gap="xs">
                      <Label htmlFor="v-min-fixed">Đơn tối thiểu (VND)</Label>
                      <Input
                        id="v-min-fixed"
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
                  )}
                </FormTwoColGrid>

                <FormTwoColGrid>
                  {discountType === "PERCENT" ? (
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
                  ) : null}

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
                </FormTwoColGrid>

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
            </CardContent>
          </Card>
        </Stack>
      </PageContainer>
    </BackofficeLayout>
  );
}
