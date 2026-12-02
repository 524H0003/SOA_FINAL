import {
  ArrowLeft,
  Save,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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


import {
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";





import {
  INGREDIENT_CATEGORIES,
  STANDARD_UNITS,
} from "../inventoryHelpers";

/** Props for the full-screen Create Ingredient view. */
export interface InventoryIngredientCreateViewProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Ingredient name value. */
  readonly newIngName: string;
  /** Ingredient name setter. */
  readonly setNewIngName: (v: string) => void;
  /** Ingredient category value. */
  readonly newIngCategory: string;
  /** Ingredient category setter. */
  readonly setNewIngCategory: (v: string) => void;
  /** Ingredient unit. */
  readonly newIngUnit: string;
  /** Ingredient unit setter. */
  readonly setNewIngUnit: (v: string) => void;
  /** Opened shelf-life hours. */
  readonly newIngShelfLifeHours: string;
  /** Opened shelf-life hours setter. */
  readonly setNewIngShelfLifeHours: (v: string) => void;
  /** Ingredient initial qty. */
  readonly newIngQty: string;
  /** Ingredient initial qty setter. */
  readonly setNewIngQty: (v: string) => void;
  /** Ingredient min threshold. */
  readonly newIngMin: string;
  /** Ingredient min threshold setter. */
  readonly setNewIngMin: (v: string) => void;
  /** Primary supplier expiry date (YYYY-MM-DD). */
  readonly newIngPrimaryExpiry: string;
  /** Primary supplier expiry date setter. */
  readonly setNewIngPrimaryExpiry: (v: string) => void;
  /** Ingredient form errors. */
  readonly ingErrors: ReadonlyMap<string, string>;
  /** Ingredient errors setter. */
  readonly setIngErrors: React.Dispatch<React.SetStateAction<Map<string, string>>>;
  /** Cancel / back handler. */
  readonly onCancel: () => void;
  /** Ingredient submit handler. */
  readonly onCreateIngredient: () => void;
}

/** Full-screen F&B workspace for registering a new inventory ingredient. */
export function InventoryIngredientCreateView(
  p: InventoryIngredientCreateViewProps,
): React.JSX.Element {
  const {
    activeBranchName: _activeBranchName,
    clearFieldError,
    newIngName,
    setNewIngName,
    newIngCategory,
    setNewIngCategory,
    newIngUnit,
    setNewIngUnit,
    newIngShelfLifeHours,
    setNewIngShelfLifeHours,
    newIngQty,
    setNewIngQty,
    newIngMin,
    setNewIngMin,
    newIngPrimaryExpiry,
    setNewIngPrimaryExpiry,
    ingErrors,
    setIngErrors,
    onCancel,
    onCreateIngredient,
  } = p;

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft />
          Quay lại kho hàng
        </Button>
        <Button onClick={onCreateIngredient}>
          <Save />
          Lưu nguyên liệu
        </Button>
      </InlineRow>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Card className="h-full p-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Thông tin định danh &amp; Bảo quản
            </CardTitle>
            <CardDescription>
              Khai báo nguyên liệu mới vào danh mục kho của nhà hàng. thông
              số chuẩn để liên kết với định lượng BOM và Kiểm soát Date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack gap="lg">
              <Stack gap="xs">
                <Label htmlFor="ing-name">Tên nguyên liệu</Label>
                <Input
                  id="ing-name"
                  className="h-11"
                  placeholder="Nhập tên nguyên liệu (VD: Ba chỉ bò Mỹ)..."
                  aria-invalid={ingErrors.has("name")}
                  value={newIngName}
                  onChange={(e) => {
                    setNewIngName(e.target.value);
                    clearFieldError(setIngErrors, "name");
                  }}
                />
                <FormFieldError message={ingErrors.get("name")} />
              </Stack>

              <FormTwoColGrid>
                <Stack gap="xs">
                  <Label htmlFor="ing-cat">Nhóm nguyên liệu</Label>
                  <FullWidthSelectBox>
                    <Select
                      value={newIngCategory}
                      onValueChange={(val) => {
                        if (val !== null) {
                          setNewIngCategory(val);
                          clearFieldError(setIngErrors, "category");
                        }
                      }}
                    >
                      <SelectTrigger
                        id="ing-cat"
                        className="h-11"
                        aria-invalid={ingErrors.has("category")}
                      >
                        <SelectValue>
                          {newIngCategory || "Chọn nhóm hàng..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {INGREDIENT_CATEGORIES.map((catOpt) => (
                          <SelectItem key={catOpt} value={catOpt}>
                            {catOpt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FullWidthSelectBox>
                  <FormFieldError message={ingErrors.get("category")} />
                </Stack>

                <Stack gap="xs">
                  <Label htmlFor="ing-unit">Đơn vị tính chuẩn</Label>
                  <FullWidthSelectBox>
                    <Select
                      value={newIngUnit}
                      onValueChange={(val) => {
                        if (val !== null) {
                          setNewIngUnit(val);
                          clearFieldError(setIngErrors, "unit");
                        }
                      }}
                    >
                      <SelectTrigger
                        id="ing-unit"
                        className="h-11"
                        aria-invalid={ingErrors.has("unit")}
                      >
                        <SelectValue>
                          {newIngUnit || "Chọn đơn vị tính..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {STANDARD_UNITS.map((unitOpt) => (
                          <SelectItem key={unitOpt} value={unitOpt}>
                            {unitOpt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FullWidthSelectBox>
                  <FormFieldError message={ingErrors.get("unit")} />
                </Stack>
              </FormTwoColGrid>

              <Stack gap="xs">
                <Label htmlFor="ing-shelf-life">
                  Hạn dùng sau mở bao bì (giờ)
                </Label>
                <Input
                  id="ing-shelf-life"
                  type="number"
                  step="1"
                  min="1"
                  className="h-11"
                  placeholder="Nhập số giờ (VD: 48)..."
                  aria-invalid={ingErrors.has("shelfLife")}
                  value={newIngShelfLifeHours}
                  onChange={(e) => {
                    setNewIngShelfLifeHours(e.target.value);
                    clearFieldError(setIngErrors, "shelfLife");
                  }}
                />
                <FormFieldError message={ingErrors.get("shelfLife")} />
                <p className="text-xs text-muted-foreground">
                  Dùng để tự động tính hạn sử dụng khi bếp khui bao bì trong mục
                  Kiểm soát Date.
                </p>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card className="h-full p-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Tồn kho &amp; Kiểm soát HSD
            </CardTitle>
            <CardDescription>
              Thiết lập tồn đầu kỳ, mức cảnh báo đặt hàng và hạn sử dụng gốc.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack gap="lg">
              <Stack gap="xs">
                <Label htmlFor="ing-qty">
                  Tồn đầu thực tế ({newIngUnit || "đơn vị"})
                </Label>
                <Input
                  id="ing-qty"
                  type="number"
                  step="0.1"
                  min="0"
                  className="h-11"
                  placeholder="Nhập số lượng tồn đầu..."
                  aria-invalid={ingErrors.has("qty")}
                  value={newIngQty}
                  onChange={(e) => {
                    setNewIngQty(e.target.value);
                    clearFieldError(setIngErrors, "qty");
                  }}
                />
                <FormFieldError message={ingErrors.get("qty")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="ing-min">
                  Ngưỡng cảnh báo hết hàng ({newIngUnit || "đơn vị"})
                </Label>
                <Input
                  id="ing-min"
                  type="number"
                  step="0.1"
                  min="0"
                  className="h-11"
                  placeholder="Nhập mức cảnh báo..."
                  aria-invalid={ingErrors.has("min")}
                  value={newIngMin}
                  onChange={(e) => {
                    setNewIngMin(e.target.value);
                    clearFieldError(setIngErrors, "min");
                  }}
                />
                <FormFieldError message={ingErrors.get("min")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="ing-exp">HSD gốc (in trên bao bì NCC)</Label>
                <DatePickerField
                  id="ing-exp"
                  value={newIngPrimaryExpiry}
                  placeholder="Chọn ngày hết hạn NCC..."
                  onChange={(val) => {
                    setNewIngPrimaryExpiry(val);
                    clearFieldError(setIngErrors, "expiry");
                  }}
                />
                <FormFieldError message={ingErrors.get("expiry")} />
                <p className="text-xs text-muted-foreground">
                  Bắt buộc nhập khi tồn đầu lớn hơn 0 để theo dõi lô hàng sắp
                  hết hạn.
                </p>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </div>
    </Stack>
  );
}

/** Props for supplier, BOM, and stocktake history dialogs. */