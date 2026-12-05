import { ArrowLeft } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { FormFieldError } from "@/src/components/layout/LayoutPrimitives";

import type { ShelfLifeTimeUnit } from "../InventoryShelfLifeSection";

const TIME_UNIT_LABELS: Record<ShelfLifeTimeUnit, string> = {
  HOUR: "Giờ",
  DAY: "Ngày",
  MONTH: "Tháng",
};

export interface ShelfLifeBtpDetailViewProps {
  readonly isNew: boolean;
  readonly isAdmin: boolean;
  readonly codeInput: string;
  readonly onCodeChange: (val: string) => void;
  readonly defaultCodeHint: string;
  readonly nameInput: string;
  readonly onNameChange: (val: string) => void;
  readonly isActive: boolean;
  readonly onIsActiveChange: (active: boolean) => void;
  readonly hoursInput: string;
  readonly onHoursChange: (val: string) => void;
  readonly timeUnit: ShelfLifeTimeUnit;
  readonly onTimeUnitChange: (unit: ShelfLifeTimeUnit) => void;
  readonly storageInput: string;
  readonly onStorageChange: (val: string) => void;
  readonly formattedDuration: string;
  readonly formattedStorage: string;
  readonly errors: ReadonlyMap<string, string>;
  readonly onBack: () => void;
  readonly onConfirmSave: () => void;
}

/** Inline full-area BTP Shelf-Life detail & direct create/edit view. */
export function ShelfLifeBtpDetailView({
  isNew,
  isAdmin,
  codeInput,
  onCodeChange,
  defaultCodeHint,
  nameInput,
  onNameChange,
  isActive,
  onIsActiveChange,
  hoursInput,
  onHoursChange,
  timeUnit,
  onTimeUnitChange,
  storageInput,
  onStorageChange,
  formattedDuration,
  formattedStorage,
  errors,
  onBack,
  onConfirmSave,
}: ShelfLifeBtpDetailViewProps): React.JSX.Element {
  const displayCode = codeInput.trim() || defaultCodeHint;

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Quay lại danh sách tiêu chuẩn BTP"
            className="shrink-0"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            {!isNew ? (
              <span className="rounded bg-muted px-2.5 py-0.5 font-mono text-sm font-medium text-foreground">
                {displayCode}
              </span>
            ) : null}
            <h2 className="truncate text-lg font-bold sm:text-xl">
              {isNew
                ? "Thêm chuẩn Bán thành phẩm (BTP)"
                : nameInput || "Bán thành phẩm"}
            </h2>
            <Badge variant={isActive ? "default" : "secondary"}>
              {isActive ? "ON" : "OFF"}
            </Badge>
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
            Thông tin Bán thành phẩm (BTP)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="btp-detail-code">Mã BTP</Label>
              {isAdmin ? (
                <Input
                  id="btp-detail-code"
                  placeholder={`VD: BTP-001 (${defaultCodeHint})`}
                  value={codeInput}
                  onChange={(e) => onCodeChange(e.target.value)}
                  className="font-mono"
                />
              ) : (
                <div className="rounded-md border bg-muted/40 px-3 py-2 font-mono text-sm font-medium">
                  {displayCode}
                </div>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="btp-detail-name">Tên Bán thành phẩm</Label>
              {isAdmin ? (
                <>
                  <Input
                    id="btp-detail-name"
                    placeholder="VD: Nước lẩu Thái cốt, Thịt bò ướp sẵn..."
                    aria-invalid={errors.has("name")}
                    value={nameInput}
                    onChange={(e) => onNameChange(e.target.value)}
                  />
                  <FormFieldError message={errors.get("name")} />
                </>
              ) : (
                <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm font-semibold">
                  {nameInput}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="btp-active-switch">Trạng thái</Label>
            <div className="flex items-center gap-3 pt-1">
              <Switch
                id="btp-active-switch"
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
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="btp-detail-hours">HSD chuẩn sau sơ chế</Label>
              {isAdmin ? (
                <>
                  <div className="flex items-center gap-2">
                    <Input
                      id="btp-detail-hours"
                      type="number"
                      min="1"
                      placeholder="VD: 24, 3..."
                      aria-invalid={errors.has("hours")}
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
                          <SelectValue>{TIME_UNIT_LABELS[timeUnit]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HOUR">Giờ</SelectItem>
                          <SelectItem value="DAY">Ngày</SelectItem>
                          <SelectItem value="MONTH">Tháng</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <FormFieldError message={errors.get("hours")} />
                </>
              ) : (
                <div className="pt-1">
                  <Badge variant="secondary" className="px-3 py-1 text-sm">
                    {formattedDuration}
                  </Badge>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="btp-detail-storage">Nhiệt độ bảo quản</Label>
              {isAdmin ? (
                <>
                  <div className="flex items-center gap-2">
                    <Input
                      id="btp-detail-storage"
                      placeholder="VD: 0-5 hoặc -18"
                      aria-invalid={errors.has("storage")}
                      value={storageInput}
                      onChange={(e) => onStorageChange(e.target.value)}
                      className="flex-1"
                    />
                    <span className="shrink-0 rounded-md border bg-muted px-3 py-2 text-sm font-semibold text-muted-foreground">
                      °C
                    </span>
                  </div>
                  <FormFieldError message={errors.get("storage")} />
                </>
              ) : (
                <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  {formattedStorage}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
