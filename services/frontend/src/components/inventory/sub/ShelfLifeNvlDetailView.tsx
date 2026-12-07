import { ArrowLeft, Image as ImageIcon, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  DatePickerField,
  FormFieldError,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient } from "@/src/types/restaurant";

import type { ShelfLifeTimeUnit } from "../InventoryShelfLifeSection";
import { formatDateVn } from "../inventoryHelpers";
import {
  compressImageFileToDataUrl,
  normalizeImageUrl,
} from "./shelfLifeMetaHelpers";

/**
 * Safely get the label for a time unit.
 * @param unit - The time unit to get the label for.
 * @returns The localized label for the time unit.
 */
function getTimeUnitLabel(unit: ShelfLifeTimeUnit): string {
  switch (unit) {
    case "HOUR":
      return "Giờ";
    case "DAY":
      return "Ngày";
    case "MONTH":
      return "Tháng";
    default:
      return "";
  }
}

/**
 * Props for the ShelfLifeNvlDetailView component.
 */
export interface ShelfLifeNvlDetailViewProps {
  readonly ingredient: Ingredient;
  readonly nvlCode: string;
  readonly unitLabel: "PAK" | "KG";
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly isAdmin: boolean;
  readonly isActive: boolean;
  readonly onIsActiveChange: (active: boolean) => void;
  readonly expiryInput: string;
  readonly onExpiryChange: (val: string) => void;
  readonly hoursInput: string;
  readonly onHoursChange: (val: string) => void;
  readonly timeUnit: ShelfLifeTimeUnit;
  readonly onTimeUnitChange: (unit: ShelfLifeTimeUnit) => void;
  readonly storageInput: string;
  readonly onStorageChange: (val: string) => void;
  readonly specificationInput: string;
  readonly onSpecificationChange: (val: string) => void;
  readonly usageInput: string;
  readonly onUsageChange: (val: string) => void;
  readonly imageUrlInput: string;
  readonly onImageUrlChange: (val: string) => void;
  readonly errorMessage: string;
  readonly formattedDuration: string;
  readonly onBack: () => void;
  readonly onConfirmSave: () => void;
}

/** Inline full-area NVL Shelf-Life detail & direct-edit view. */
export function ShelfLifeNvlDetailView({
  ingredient,
  nvlCode,
  unitLabel,
  supplierCode,
  supplierName,
  isAdmin,
  isActive,
  onIsActiveChange,
  expiryInput,
  onExpiryChange,
  hoursInput,
  onHoursChange,
  timeUnit,
  onTimeUnitChange,
  storageInput,
  onStorageChange,
  specificationInput,
  onSpecificationChange,
  usageInput,
  onUsageChange,
  imageUrlInput,
  onImageUrlChange,
  errorMessage,
  formattedDuration,
  onBack,
  onConfirmSave,
}: ShelfLifeNvlDetailViewProps): React.JSX.Element {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imgLoadError, setImgLoadError] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>("");

  const resolvedImageUrl = normalizeImageUrl(imageUrlInput);

  useEffect(() => {
    setImgLoadError(false);
    setUploadError("");
  }, [resolvedImageUrl]);

  async function handleFileSelect(
    e: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onImageUrlChange(dataUrl);
      setImgLoadError(false);
      setUploadError("");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Không thể xử lý tệp ảnh.",
      );
    }
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <div
        className={
          "bg-card flex flex-wrap items-center justify-between " +
          "gap-4 rounded-xl border px-5 py-3.5"
        }
      >
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Quay lại danh sách tiêu chuẩn NVL"
            className="shrink-0"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span
              className={
                "bg-muted text-foreground rounded px-2.5 py-0.5 " +
                "font-mono text-sm font-medium"
              }
            >
              {nvlCode}
            </span>
            <h2 className="truncate text-lg font-bold sm:text-xl">
              {ingredient.name}
            </h2>
          </div>
        </div>

        {isAdmin ? (
          <Button type="button" onClick={onConfirmSave} className="shrink-0">
            Xác nhận lưu
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Thông tin định danh &amp; Nhà cung cấp
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs">Mã NVL</Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 font-mono text-sm font-medium">
              {nvlCode}
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
            <Label className="text-muted-foreground text-xs">
              Nguyên vật liệu
            </Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm font-semibold">
              {ingredient.name}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs">Đơn vị</Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm font-medium">
              {unitLabel}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs">Mã NCC</Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 font-mono text-sm">
              {supplierCode}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs">Tên NCC</Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm">
              {supplierName}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs">
              Ngày điều chỉnh
            </Label>
            <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm">
              {ingredient.updatedAt
                ? formatDateVn(ingredient.updatedAt.slice(0, 10))
                : "Chưa cập nhật"}
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <Label htmlFor="nvl-active-switch">Trạng thái</Label>
            <div className="flex items-center gap-3 pt-1">
              <Switch
                id="nvl-active-switch"
                checked={isActive}
                disabled={!isAdmin}
                onCheckedChange={onIsActiveChange}
              />
              <span className="text-sm font-medium">
                {isActive ? "ON" : "OFF"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Quy chuẩn Hạn sử dụng &amp; Bảo quản
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label>HSD gốc NCC</Label>
              {isAdmin ? (
                <DatePickerField
                  value={expiryInput}
                  placeholder="Chọn hạn sử dụng..."
                  onChange={onExpiryChange}
                />
              ) : (
                <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm">
                  {ingredient.primaryExpiryDate
                    ? formatDateVn(ingredient.primaryExpiryDate)
                    : "Chưa cập nhật"}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="detail-rule-hours">Chuẩn sau khui</Label>
              {isAdmin ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="detail-rule-hours"
                    type="number"
                    min="1"
                    placeholder="VD: 24, 3..."
                    aria-invalid={errorMessage.length > 0}
                    value={hoursInput}
                    onChange={(e) => onHoursChange(e.target.value)}
                    className="flex-1"
                  />
                  <div className="w-28 shrink-0">
                    <Select
                      value={timeUnit}
                      onValueChange={(v) => {
                        if (v === "HOUR" || v === "DAY" || v === "MONTH") {
                          onTimeUnitChange(v);
                        }
                      }}
                    >
                      <SelectTrigger aria-label="Đơn vị thời gian">
                        <SelectValue>{getTimeUnitLabel(timeUnit)}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HOUR">Giờ</SelectItem>
                        <SelectItem value="DAY">Ngày</SelectItem>
                        <SelectItem value="MONTH">Tháng</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="pt-1">
                  <Badge variant="outline" className="px-3 py-1 text-sm">
                    {formattedDuration}
                  </Badge>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="detail-rule-storage">Nhiệt độ bảo quản</Label>
              {isAdmin ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="detail-rule-storage"
                    placeholder="VD: 0-5 hoặc -18"
                    value={storageInput}
                    onChange={(e) => onStorageChange(e.target.value)}
                    className="flex-1"
                  />
                  <span
                    className={
                      "bg-muted text-muted-foreground shrink-0 rounded-md " +
                      "border px-3 py-2 text-sm font-semibold"
                    }
                  >
                    °C
                  </span>
                </div>
              ) : (
                <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm">
                  {ingredient.storageCondition || "0–5°C"}
                </div>
              )}
            </div>
          </div>

          <FormFieldError message={errorMessage} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Quy cách, Cách sử dụng &amp; Hình ảnh
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="detail-spec">Quy cách</Label>
            {isAdmin ? (
              <Input
                id="detail-spec"
                placeholder="VD: Gói 500g, Thùng 10 PAK..."
                value={specificationInput}
                onChange={(e) => onSpecificationChange(e.target.value)}
              />
            ) : (
              <div className="bg-muted/40 rounded-md border px-3 py-2 text-sm">
                {specificationInput.trim() || "—"}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-usage">Cách sử dụng</Label>
            {isAdmin ? (
              <Textarea
                id="detail-usage"
                rows={4}
                placeholder="Nhập hướng dẫn sử dụng và bảo quản..."
                value={usageInput}
                onChange={(e) => onUsageChange(e.target.value)}
              />
            ) : (
              <div
                className={
                  "bg-muted/40 min-h-[88px] rounded-md border px-3 " +
                  "py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                }
              >
                {usageInput.trim() || "—"}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <Label htmlFor="detail-image-url">Hình ảnh NVL</Label>
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id="detail-image-url"
                  type="url"
                  placeholder="Dán đường dẫn ảnh (https://...)"
                  value={
                    imageUrlInput.startsWith("data:image/") ? "" : imageUrlInput
                  }
                  onChange={(e) =>
                    onImageUrlChange(normalizeImageUrl(e.target.value))
                  }
                  className="min-w-[220px] flex-1"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleFileSelect(e)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 gap-1.5"
                >
                  <Upload className="size-4" />
                  Chọn ảnh từ thiết bị
                </Button>
                {resolvedImageUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Xóa hình ảnh"
                    onClick={() => onImageUrlChange("")}
                    className="shrink-0"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
            ) : null}

            <FormFieldError message={uploadError} />

            {resolvedImageUrl && !imgLoadError ? (
              <div
                className={
                  "bg-muted/20 overflow-hidden rounded-lg border p-3"
                }
              >
                <img
                  src={resolvedImageUrl}
                  alt={ingredient.name}
                  onError={() => setImgLoadError(true)}
                  className="mx-auto max-h-72 rounded-md object-contain"
                />
              </div>
            ) : (
              <div
                className={
                  "bg-muted/20 text-muted-foreground flex h-36 flex-col " +
                  "items-center justify-center gap-2 rounded-lg " +
                  "border border-dashed"
                }
              >
                <ImageIcon className="size-8 opacity-40" />
                <span className="text-xs">
                  {imgLoadError
                    ? "Không thể tải hình ảnh từ đường dẫn này."
                    : "Chưa có hình ảnh"}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
