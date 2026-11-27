import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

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
} from "@/components/layout/LayoutPrimitives";
import type {
  BomItem,
  Ingredient,
  ItemModifier,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";

import type { UpsertDishRecipePayload } from "./KitchenRecipeSection";

const STANDARD_CATEGORIES: readonly string[] = [
  "Nước lẩu",
  "Thịt nhúng",
  "Hải sản",
  "Viên thả lẩu",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ uống",
];

/** Props for the full-screen recipe editor modal. */
export interface KitchenRecipeEditorProps {
  /** Whether currently in edit mode (vs create mode). */
  readonly isEditing: boolean;
  /** Dish being edited, undefined for create mode. */
  readonly editingDish?: MenuItem;
  /** Branch/global ingredient catalog used when editing BOM lines. */
  readonly ingredientPool: readonly Ingredient[];
  /** Callback invoked when Admin saves a created or edited dish recipe. */
  readonly onUpsertDishRecipe: (
    payload: UpsertDishRecipePayload,
  ) => boolean | Promise<boolean>;
  /** Close handler. */
  readonly onClose: () => void;
}

/** Safely converts select value into KitchenStation. */
function parseStation(val: string | null): KitchenStation {
  if (val === "HOT_POT" || val === "COLD_PREP" || val === "BAR") {
    return val;
  }
  return "HOT_POT";
}

/** Returns concise Vietnamese station label for recipe cards. */
function getStationText(station: KitchenStation): string {
  switch (station) {
    case "HOT_POT":
      return "Bếp Nóng";
    case "COLD_PREP":
      return "Bếp Lạnh";
    case "BAR":
      return "Quầy Bar";
  }
}

/** Resolves effective SOP steps for display without leading number prefixes. */
function resolveEffectiveSopSteps(dish: MenuItem): readonly string[] {
  const raw =
    dish.recipeSteps && dish.recipeSteps.length > 0
      ? dish.recipeSteps
      : getStationSopSteps(dish);
  return raw.map((step) => step.replace(/^\d+\.\s*/, ""));
}

/** Returns standardized step-by-step preparation & plating SOP by station. */
function getStationSopSteps(dish: MenuItem): readonly string[] {
  switch (dish.station) {
    case "HOT_POT":
      return [
        "Cân đúng định lượng cốt lẩu & gia vị theo bảng BOM.",
        "Hòa với nước dùng tiêu chuẩn, đun sôi đều trước khi ra pass.",
        "Trang trí bề mặt theo đúng ảnh thành phẩm mẫu.",
      ];
    case "COLD_PREP":
      return [
        "Kiểm tra tem Date NVL/BTP trước khi lấy lên thớt.",
        "Cân đủ trọng lượng tiêu chuẩn (hoặc nhân hệ số phần).",
        "Xếp khay/đĩa và trang trí đúng bố cục ảnh mẫu.",
      ];
    case "BAR":
      return [
        "Đong cốt trà/siro theo đúng định lượng chuẩn.",
        "Thêm đá định mức, lắc đều và đổ ra ly tiêu chuẩn.",
        "Gắn topping & trang trí giống ảnh mẫu trước khi giao.",
      ];
  }
}

/** Editable draft row inside the full-screen BOM editor. */
interface DraftBomRow {
  /** Ingredient ID from ingredientPool. */
  readonly ingredientId: string;
  /** Raw string input for numeric quantity validation. */
  readonly quantityText: string;
}

/** Editable draft row inside the Modifiers & Portion Factor editor. */
interface DraftModifierRow {
  /** Modifier identifier. */
  readonly id: string;
  /** Customer-facing modifier name e.g. Tiêu chuẩn, Phần lớn. */
  readonly name: string;
  /** BOM quantity multiplier text e.g. 1, 1.4. */
  readonly factorText: string;
  /** Extra surcharge in VND text e.g. 0, 45000. */
  readonly priceText: string;
}

/** Full-screen Create/Edit view mirroring the outer card structure. */
export function KitchenRecipeEditor({
  isEditing,
  editingDish,
  ingredientPool,
  onUpsertDishRecipe,
  onClose,
}: KitchenRecipeEditorProps): React.JSX.Element {
  const [dishName, setDishName] = useState<string>("");
  const [dishCategory, setDishCategory] = useState<string>("Nước lẩu");
  const [dishStation, setDishStation] = useState<KitchenStation>("HOT_POT");
  const [dishDesc, setDishDesc] = useState<string>("");
  const [dishImageUrl, setDishImageUrl] = useState<string>("");
  const [draftBom, setDraftBom] = useState<readonly DraftBomRow[]>([]);
  const [draftSteps, setDraftSteps] = useState<readonly string[]>([]);
  const [draftModifiers, setDraftModifiers] = useState<
    readonly DraftModifierRow[]
  >([]);
  const [formError, setFormError] = useState<string>("");
  const [nameError, setNameError] = useState<string>("");

  const categoryChoices = STANDARD_CATEGORIES.includes(dishCategory)
    ? STANDARD_CATEGORIES
    : [...STANDARD_CATEGORIES, dishCategory];

  /** Initialize form state when dish changes. */
  function initializeForm(): void {
    setFormError("");
    setNameError("");
    if (editingDish) {
      setDishName(editingDish.name);
      setDishCategory(editingDish.category);
      setDishStation(editingDish.station);
      setDishDesc(editingDish.description);
      setDishImageUrl(editingDish.imageUrl ?? "");
      setDraftBom(
        editingDish.bom.map((b) => ({
          ingredientId: b.ingredientId,
          quantityText: String(b.baseQuantity),
        })),
      );
      setDraftSteps(resolveEffectiveSopSteps(editingDish));
      setDraftModifiers(
        editingDish.modifiers.map((m) => ({
          id: m.id,
          name: m.name,
          factorText: String(m.quantityFactor),
          priceText: String(m.additionalPrice),
        })),
      );
    } else {
      setDishName("");
      setDishCategory("Nước lẩu");
      setDishStation("HOT_POT");
      setDishDesc("");
      setDishImageUrl("");
      setDraftBom([]);
      setDraftSteps([
        "Kiểm tra nguyên liệu & tem Date đạt chuẩn trước khi chế biến.",
        "Cân đúng định lượng theo bảng BOM và bày trí theo ảnh mẫu.",
      ]);
      setDraftModifiers([
        { id: "MOD-1", name: "Tiêu chuẩn", factorText: "1", priceText: "0" },
        {
          id: "MOD-2",
          name: "Phần lớn",
          factorText: "1.4",
          priceText: "45000",
        },
      ]);
    }
  }

  useEffect(() => {
    initializeForm();
  }, [editingDish]);

  /** Appends an unused ingredient row to the BOM draft list. */
  function handleAddBomRow(): void {
    const usedIds = new Set(draftBom.map((r) => r.ingredientId));
    const candidate =
      ingredientPool.find((i) => !usedIds.has(i.id)) ?? ingredientPool[0];
    if (!candidate) {
      return;
    }
    setDraftBom([
      ...draftBom,
      { ingredientId: candidate.id, quantityText: "0.1" },
    ]);
    setFormError("");
  }

  /** Validates and saves dish info, BOM quantities, and SOP steps. */
  async function handleSave(): Promise<void> {
    if (dishName.trim().length === 0) {
      setNameError("Vui lòng nhập tên món ăn.");
      return;
    }
    const nextBom: BomItem[] = [];
    for (const row of draftBom) {
      const qty = Number(row.quantityText);
      if (
        row.quantityText.trim().length === 0 ||
        Number.isNaN(qty) ||
        qty <= 0
      ) {
        setFormError("Định lượng nguyên liệu phải là số lớn hơn 0.");
        return;
      }
      const ing = ingredientPool.find((i) => i.id === row.ingredientId);
      const fallbackBom = editingDish?.bom.find(
        (b) => b.ingredientId === row.ingredientId,
      );
      nextBom.push({
        ingredientId: row.ingredientId,
        ingredientName:
          ing?.name ?? fallbackBom?.ingredientName ?? row.ingredientId,
        baseQuantity: qty,
        unit: ing?.unit ?? fallbackBom?.unit ?? "kg",
      });
    }
    const cleanedSteps = draftSteps
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const nextModifiers: ItemModifier[] = [];
    for (const mod of draftModifiers) {
      const cleanModName = mod.name.trim();
      const factor = Number(mod.factorText);
      const addPrice = Number(mod.priceText || "0");
      if (cleanModName.length === 0) {
        setFormError("Vui lòng nhập tên tùy chọn phần ăn.");
        return;
      }
      if (Number.isNaN(factor) || factor <= 0 || Number.isNaN(addPrice)) {
        setFormError("Hệ số phần (> 0) và phụ thu phải là số hợp lệ.");
        return;
      }
      nextModifiers.push({
        id: mod.id,
        name: cleanModName,
        quantityFactor: factor,
        additionalPrice: addPrice,
      });
    }
    const ok = await onUpsertDishRecipe({
      id: isEditing ? editingDish?.id : undefined,
      name: dishName,
      category: dishCategory,
      station: dishStation,
      description: dishDesc,
      imageUrl: dishImageUrl,
      bom: nextBom,
      recipeSteps: cleanedSteps,
      modifiers: nextModifiers,
    });
    if (ok) {
      onClose();
    }
  }

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onClose}>
          <ArrowLeft />
          Quay lại danh sách
        </Button>
        <Button onClick={handleSave}>Lưu công thức & BOM</Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <CardTitle>
            {isEditing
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
                onClick={handleAddBomRow}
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
