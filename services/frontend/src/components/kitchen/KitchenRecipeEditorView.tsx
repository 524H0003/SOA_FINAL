import type { Dispatch, SetStateAction } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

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
import {
  DishImagePickerBox,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient, KitchenStation } from "@/src/types/restaurant";

/** Payload saved from the full-screen Recipe & BOM editor. */
import {
  type DraftBomRow,
  type DraftModifierRow,
  getStationText,
  parseStation,
} from "./KitchenRecipeHelpers";

/** Props for full-screen Recipe & BOM editor. */
export interface KitchenRecipeEditorViewProps {
  /** Identifier of the dish being edited. */
  readonly editingId: string | undefined;
  /** Name of the dish being edited. */
  readonly dishName: string;
  /** Updates the dish name. */
  readonly setDishName: (v: string) => void;
  /** Category assigned to the dish. */
  readonly dishCategory: string;
  /** Updates the dish category. */
  readonly setDishCategory: (v: string) => void;
  /** Kitchen station assigned to the dish. */
  readonly dishStation: KitchenStation;
  /** Updates the dish kitchen station. */
  readonly setDishStation: (v: KitchenStation) => void;
  /** Description of the dish. */
  readonly dishDesc: string;
  /** Updates the dish description. */
  readonly setDishDesc: (v: string) => void;
  /** Image URL for the dish. */
  readonly dishImageUrl: string;
  /** Updates the dish image URL. */
  readonly setDishImageUrl: (v: string) => void;
  /** Draft bill-of-materials rows for the recipe. */
  readonly draftBom: readonly DraftBomRow[];
  /** Updates the draft bill-of-materials rows. */
  readonly setDraftBom: Dispatch<SetStateAction<readonly DraftBomRow[]>>;
  /** Draft preparation steps for the recipe. */
  readonly draftSteps: readonly string[];
  /** Updates the draft preparation steps. */
  readonly setDraftSteps: Dispatch<SetStateAction<readonly string[]>>;
  /** Draft modifier rows for the recipe. */
  readonly draftModifiers: readonly DraftModifierRow[];
  /** Updates the draft modifier rows. */
  readonly setDraftModifiers: Dispatch<
    SetStateAction<readonly DraftModifierRow[]>
  >;
  /** Form-level validation error message. */
  readonly formError: string;
  /** Updates the form-level error message. */
  readonly setFormError: (v: string) => void;
  /** Validation error for the dish name. */
  readonly nameError: string;
  /** Updates the dish name validation error. */
  readonly setNameError: (v: string) => void;
  /** Available dish category choices. */
  readonly categoryChoices: readonly string[];
  /** Ingredients available for recipe rows. */
  readonly ingredientPool: readonly Ingredient[];
  /** Closes the recipe editor. */
  readonly onClose: () => void;
  /** Adds a new bill-of-materials row. */
  readonly onAddBomRow: () => void;
  /** Saves the recipe draft. */
  readonly onSave: () => void;
}

/** Renders the full-screen Recipe & BOM editor. */
export function KitchenRecipeEditorView({
  editingId,
  dishName,
  setDishName,
  dishCategory,
  setDishCategory,
  dishStation,
  setDishStation,
  dishDesc,
  setDishDesc,
  dishImageUrl,
  setDishImageUrl,
  draftBom,
  setDraftBom,
  draftSteps,
  setDraftSteps,
  draftModifiers,
  setDraftModifiers,
  formError,
  setFormError,
  nameError,
  setNameError,
  categoryChoices,
  ingredientPool,
  onClose,
  onAddBomRow,
  onSave,
}: KitchenRecipeEditorViewProps): React.JSX.Element {
  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={() => onClose()}>
          <ArrowLeft />
          Quay lại danh sách
        </Button>
        <Button onClick={onSave}>Lưu công thức & BOM</Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <CardTitle>
            {editingId
              ? `Thông tin món — ${dishName || "Chỉnh sửa"}`
              : "Tạo công thức món & BOM mới"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <Stack gap="xs">
              <Label>Ảnh thành phẩm mẫu</Label>
              <DishImagePickerBox
                imageUrl={dishImageUrl}
                onChange={setDishImageUrl}
              />
            </Stack>

            <div className="lg:col-span-2">
              <Stack gap="md">
                <Stack gap="xs">
                  <Label htmlFor="recipe-dish-name">Tên món ăn</Label>
                  <Input
                    id="recipe-dish-name"
                    aria-invalid={nameError.length > 0}
                    value={dishName}
                    onChange={(e) => {
                      setDishName(e.target.value);
                      setNameError("");
                    }}
                    placeholder="Nhập tên món lẩu, thịt nhúng hoặc đồ uống..."
                  />
                  <FormFieldError message={nameError || undefined} />
                </Stack>

                <FormTwoColGrid>
                  <Stack gap="xs">
                    <Label htmlFor="recipe-dish-cat">Danh mục món</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={dishCategory}
                        onValueChange={(v) => {
                          if (v) {
                            setDishCategory(v);
                          }
                        }}
                      >
                        <SelectTrigger id="recipe-dish-cat">
                          <SelectValue>{dishCategory}</SelectValue>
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
                        onValueChange={(v) => setDishStation(parseStation(v))}
                      >
                        <SelectTrigger>
                          <SelectValue>
                            {getStationText(dishStation)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HOT_POT">Bếp Nóng</SelectItem>
                          <SelectItem value="COLD_PREP">Bếp Lạnh</SelectItem>
                          <SelectItem value="BAR">Quầy Bar</SelectItem>
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                  </Stack>
                </FormTwoColGrid>

                <Stack gap="xs">
                  <Label htmlFor="recipe-dish-desc">
                    Mô tả hương vị & thành phẩm
                  </Label>
                  <Input
                    id="recipe-dish-desc"
                    value={dishDesc}
                    onChange={(e) => setDishDesc(e.target.value)}
                    placeholder="Nhập mô tả ngắn hiển thị trên thẻ công thức..."
                  />
                </Stack>
              </Stack>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <InlineRow justify="between">
              <CardTitle>1. Định lượng chuẩn (1 phần)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                disabled={ingredientPool.length === 0}
                onClick={onAddBomRow}
              >
                <Plus />
                Thêm NVL
              </Button>
            </InlineRow>
          </CardHeader>
          <CardContent>
            <Stack gap="sm">
              {draftBom.length === 0 ? (
                <SurfaceBox>
                  <MutedText>Chưa có nguyên liệu nào trong BOM.</MutedText>
                </SurfaceBox>
              ) : (
                draftBom.map((row, idx) => {
                  const ing = ingredientPool.find(
                    (i) => i.id === row.ingredientId,
                  );
                  return (
                    <SurfaceBox key={`${row.ingredientId}-${idx}`}>
                      <div className="flex items-center gap-2.5">
                        <div className="min-w-0 flex-1">
                          <Select
                            value={row.ingredientId}
                            onValueChange={(val) => {
                              if (!val) {
                                return;
                              }
                              setDraftBom((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, ingredientId: val }
                                    : item,
                                ),
                              );
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue>
                                {ing?.name ?? row.ingredientId}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {ingredientPool.map((item) => (
                                <SelectItem key={item.id} value={item.id}>
                                  {item.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={row.quantityText}
                          onChange={(e) => {
                            setFormError("");
                            const val = e.target.value;
                            setDraftBom((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, quantityText: val }
                                  : item,
                              ),
                            );
                          }}
                          className="w-28 text-right tabular-nums"
                          aria-label={`Định lượng ${ing?.name ?? "nguyên liệu"}`}
                        />
                        <Badge variant="outline" className="shrink-0">
                          {ing?.unit ?? "kg"}
                        </Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Xóa nguyên liệu"
                          onClick={() =>
                            setDraftBom((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                        >
                          <Trash2 className="text-muted-foreground size-4" />
                        </Button>
                      </div>
                    </SurfaceBox>
                  );
                })
              )}
              {formError.length > 0 ? (
                <FormFieldError message={formError} />
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <InlineRow justify="between">
              <CardTitle>Hệ số phần (Modifiers)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setDraftModifiers((prev) => [
                    ...prev,
                    {
                      id: `MOD-${Date.now().toString().slice(-4)}`,
                      name: "",
                      factorText: "1",
                      priceText: "0",
                    },
                  ])
                }
              >
                <Plus />
                Thêm tùy chọn
              </Button>
            </InlineRow>
          </CardHeader>
          <CardContent>
            <Stack gap="sm">
              {draftModifiers.length === 0 ? (
                <SurfaceBox>
                  <MutedText>
                    Chưa có tùy chọn kích cỡ hoặc hương vị riêng.
                  </MutedText>
                </SurfaceBox>
              ) : (
                draftModifiers.map((mod, idx) => (
                  <SurfaceBox key={mod.id}>
                    <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
                      <Input
                        value={mod.name}
                        placeholder="Tên tùy chọn (VD: Phần lớn, Ít cay...)"
                        onChange={(e) => {
                          setFormError("");
                          const val = e.target.value;
                          setDraftModifiers((prev) =>
                            prev.map((m, i) =>
                              i === idx ? { ...m, name: val } : m,
                            ),
                          );
                        }}
                        className="min-w-44 flex-1"
                      />
                      <div className="flex shrink-0 items-center gap-1.5">
                        <MutedText>Hệ số (×):</MutedText>
                        <Input
                          type="number"
                          step="0.05"
                          min="0.1"
                          value={mod.factorText}
                          onChange={(e) => {
                            setFormError("");
                            const val = e.target.value;
                            setDraftModifiers((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, factorText: val } : m,
                              ),
                            );
                          }}
                          className="w-20 text-right tabular-nums"
                          aria-label={`Hệ số phần ${mod.name || idx + 1}`}
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <MutedText>Phụ thu (đ):</MutedText>
                        <Input
                          type="number"
                          step="1000"
                          value={mod.priceText}
                          onChange={(e) => {
                            setFormError("");
                            const val = e.target.value;
                            setDraftModifiers((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, priceText: val } : m,
                              ),
                            );
                          }}
                          className="w-28 text-right tabular-nums"
                          aria-label={`Phụ thu ${mod.name || idx + 1}`}
                        />
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Xóa tùy chọn ${mod.name || idx + 1}`}
                        onClick={() =>
                          setDraftModifiers((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                      >
                        <Trash2 className="text-muted-foreground size-4" />
                      </Button>
                    </div>
                  </SurfaceBox>
                ))
              )}
            </Stack>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>2. Quy trình chế biến & trang trí mẫu</CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDraftSteps((prev) => [...prev, ""])}
            >
              <Plus />
              Thêm bước
            </Button>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Stack gap="sm">
            {draftSteps.length === 0 ? (
              <SurfaceBox>
                <MutedText>Chưa có bước hướng dẫn nào.</MutedText>
              </SurfaceBox>
            ) : (
              draftSteps.map((step, idx) => (
                <SurfaceBox key={`sop-step-${idx + 1}`}>
                  <div className="flex items-center gap-2.5">
                    <Badge variant="secondary" className="shrink-0">
                      B{idx + 1}
                    </Badge>
                    <Input
                      value={step}
                      placeholder={`Nhập hướng dẫn bước ${idx + 1}...`}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraftSteps((prev) =>
                          prev.map((s, i) => (i === idx ? val : s)),
                        );
                      }}
                      className="min-w-0 flex-1"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Xóa bước ${idx + 1}`}
                      onClick={() =>
                        setDraftSteps((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                    >
                      <Trash2 className="text-muted-foreground size-4" />
                    </Button>
                  </div>
                </SurfaceBox>
              ))
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
