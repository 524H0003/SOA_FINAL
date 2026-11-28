import { ArrowLeft } from "lucide-react";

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
import {
  DishImagePickerBox,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import type { KitchenStation } from "@/src/types/restaurant";
import { getStationLabel } from "@/src/utils/formatters";

/** Dish promotional badge option or NONE. */
export type DishBadgeChoice = "NONE" | "HOT" | "NEW" | "BEST_SELLER";

/** Safely converts string into KitchenStation without type assertions. */
export function parseStation(val: string | null): KitchenStation {
  if (val === "HOT_POT" || val === "COLD_PREP" || val === "BAR") {
    return val;
  }
  return "COLD_PREP";
}

/** Safely converts select string into DishBadgeChoice. */
export function parseBadgeChoice(val: string | null): DishBadgeChoice {
  if (val === "HOT" || val === "NEW" || val === "BEST_SELLER") {
    return val;
  }
  return "NONE";
}

/** Returns Vietnamese label for dish merchandising badge. */
export function getBadgeText(badge: DishBadgeChoice): string {
  switch (badge) {
    case "HOT":
      return "Nổi bật";
    case "NEW":
      return "Món mới";
    case "BEST_SELLER":
      return "Bán chạy";
    case "NONE":
      return "Không gắn nhãn";
  }
}

/** Props for CatalogDishEditor. */
export interface CatalogDishEditorProps {
  /** Existing dish id when editing, otherwise undefined. */
  readonly editingId?: string;
  /** Dish display name. */
  readonly dishName: string;
  /** Selected category label. */
  readonly dishCat: string;
  /** Available category options. */
  readonly categoryChoices: readonly string[];
  /** Target kitchen preparation station. */
  readonly dishStation: KitchenStation;
  /** Price text buffer. */
  readonly dishPrice: string;
  /** Short description text. */
  readonly dishDesc: string;
  /** Dish photography image URL. */
  readonly dishImageUrl: string;
  /** Promotional badge choice. */
  readonly dishBadge: DishBadgeChoice;
  /** Field validation error messages keyed by field id. */
  readonly dishErrors: ReadonlyMap<string, string>;
  /** Updates dish name and clears name error. */
  readonly onDishNameChange: (val: string) => void;
  /** Updates category label. */
  readonly onDishCatChange: (val: string) => void;
  /** Updates kitchen station. */
  readonly onDishStationChange: (val: KitchenStation) => void;
  /** Updates price text and clears price error. */
  readonly onDishPriceChange: (val: string) => void;
  /** Updates short description. */
  readonly onDishDescChange: (val: string) => void;
  /** Updates image URL. */
  readonly onDishImageUrlChange: (val: string) => void;
  /** Updates merchandising badge choice. */
  readonly onDishBadgeChange: (val: DishBadgeChoice) => void;
  /** Returns to catalog list view. */
  readonly onBack: () => void;
  /** Persists created or updated dish. */
  readonly onSave: () => void;
}

/** Full-page form view for creating or editing a catalog menu item. */
export function CatalogDishEditor({
  editingId,
  dishName,
  dishCat,
  categoryChoices,
  dishStation,
  dishPrice,
  dishDesc,
  dishImageUrl,
  dishBadge,
  dishErrors,
  onDishNameChange,
  onDishCatChange,
  onDishStationChange,
  onDishPriceChange,
  onDishDescChange,
  onDishImageUrlChange,
  onDishBadgeChange,
  onBack,
  onSave,
}: CatalogDishEditorProps): React.JSX.Element {
  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Quay lại thực đơn
        </Button>
        <Button onClick={onSave}>Lưu thông tin món</Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <CardTitle>
            {editingId
              ? `Chỉnh sửa món ăn — ${dishName || "Món ăn"}`
              : "Thêm món lẩu mới"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <Stack gap="xs">
              <Label>Hình ảnh món ăn</Label>
              <DishImagePickerBox
                imageUrl={dishImageUrl}
                onChange={onDishImageUrlChange}
              />
            </Stack>

            <div className="lg:col-span-2">
              <Stack gap="md">
                <Stack gap="xs">
                  <Label htmlFor="dish-name">Tên món ăn</Label>
                  <Input
                    id="dish-name"
                    aria-invalid={Boolean(dishErrors.get("name"))}
                    placeholder="Nhập tên món ăn..."
                    value={dishName}
                    onChange={(e) => onDishNameChange(e.target.value)}
                  />
                  <FormFieldError message={dishErrors.get("name")} />
                </Stack>

                <FormTwoColGrid>
                  <Stack gap="xs">
                    <Label htmlFor="dish-cat">Danh mục món</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={dishCat}
                        onValueChange={(v) => {
                          if (v !== null) {
                            onDishCatChange(v);
                          }
                        }}
                      >
                        <SelectTrigger id="dish-cat">
                          <SelectValue>{dishCat}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {categoryChoices.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>

                  <Stack gap="xs">
                    <Label>Trạm chế biến</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={dishStation}
                        onValueChange={(v) =>
                          onDishStationChange(parseStation(v))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue>
                            {getStationLabel(dishStation)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HOT_POT">
                            Bếp Nóng (Nước lẩu)
                          </SelectItem>
                          <SelectItem value="COLD_PREP">
                            Bếp Lạnh (Thịt & Hải sản)
                          </SelectItem>
                          <SelectItem value="BAR">
                            Quầy Bar & Đồ uống
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>
                </FormTwoColGrid>

                <FormTwoColGrid>
                  <Stack gap="xs">
                    <Label htmlFor="dish-price">Giá niêm yết (VND)</Label>
                    <Input
                      id="dish-price"
                      type="number"
                      step="1000"
                      min="0"
                      aria-invalid={Boolean(dishErrors.get("price"))}
                      placeholder="Nhập giá bán..."
                      value={dishPrice}
                      onChange={(e) => onDishPriceChange(e.target.value)}
                    />
                    <FormFieldError message={dishErrors.get("price")} />
                  </Stack>

                  <Stack gap="xs">
                    <Label htmlFor="dish-badge">Nhãn nổi bật</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={dishBadge}
                        onValueChange={(val) =>
                          onDishBadgeChange(parseBadgeChoice(val))
                        }
                      >
                        <SelectTrigger id="dish-badge">
                          <SelectValue>{getBadgeText(dishBadge)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Không gắn nhãn</SelectItem>
                          <SelectItem value="BEST_SELLER">Bán chạy</SelectItem>
                          <SelectItem value="HOT">Nổi bật</SelectItem>
                          <SelectItem value="NEW">Món mới</SelectItem>
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>
                </FormTwoColGrid>

                <Stack gap="xs">
                  <Label htmlFor="dish-desc">Mô tả ngắn</Label>
                  <Input
                    id="dish-desc"
                    placeholder="Nhập mô tả món ăn..."
                    value={dishDesc}
                    onChange={(e) => onDishDescChange(e.target.value)}
                  />
                </Stack>
              </Stack>
            </div>
          </div>
        </CardContent>
      </Card>
    </Stack>
  );
}
