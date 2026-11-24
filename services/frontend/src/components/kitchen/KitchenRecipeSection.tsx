import {
  ArrowLeft,
  BookOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useState } from "react";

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
  EmptyState,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  GridLayout,
  InlineRow,
  MetricValue,
  MutedText,
  PaginationBar,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  BomItem,
  Ingredient,
  ItemModifier,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";

/** Payload saved from the full-screen Recipe & BOM editor. */
export interface UpsertDishRecipePayload {
  /** Existing dish ID when editing, omitted when creating a new recipe. */
  readonly id?: string;
  /** Dish display name. */
  readonly name: string;
  /** Menu category name. */
  readonly category: string;
  /** Target kitchen preparation station. */
  readonly station: KitchenStation;
  /** Default price when creating a brand new dish. */
  readonly price?: number;
  /** Short dish description shown on card. */
  readonly description: string;
  /** Plating reference image URL. */
  readonly imageUrl?: string;
  /** Ingredient BOM weights per standard portion. */
  readonly bom: readonly BomItem[];
  /** Numberless step-by-step preparation & plating SOP instructions. */
  readonly recipeSteps: readonly string[];
  /** Portion sizes / taste options and BOM scaling factors. */
  readonly modifiers?: readonly ItemModifier[];
}

/** Props for Unified Recipe (SOP) & BOM Lookup / Full-screen Governance view. */
export interface KitchenRecipeSectionProps {
  /** Whether current user belongs to Admin/HTTT role allowed to create/edit. */
  readonly isAdmin?: boolean;
  /** Full menu item catalog including BOM recipes and plating photos. */
  readonly menuItems: readonly MenuItem[];
  /** Branch/global ingredient catalog used when editing BOM lines. */
  readonly ingredientPool?: readonly Ingredient[];
  /** Callback invoked when Admin saves a created or edited dish recipe. */
  readonly onUpsertDishRecipe?: (payload: UpsertDishRecipePayload) => boolean;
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

const STANDARD_CATEGORIES: readonly string[] = [
  "Nước lẩu",
  "Thịt nhúng",
  "Hải sản",
  "Viên thả lẩu",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ uống",
];

const RECIPES_PER_PAGE = 4;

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

/** Resolves effective SOP steps for display without leading number prefixes. */
function resolveEffectiveSopSteps(dish: MenuItem): readonly string[] {
  const raw =
    dish.recipeSteps && dish.recipeSteps.length > 0
      ? dish.recipeSteps
      : getStationSopSteps(dish);
  return raw.map((step) => step.replace(/^\d+\.\s*/, ""));
}

/**
 * Unified Recipe (SOP) & BOM workstation:
 * - Submit-based full-width search bar + station filter pills + + Tạo công thức
 * - Balanced 2-column recipe cards with dish photo, BOM quantities, & SOP steps
 * - Full-screen Create/Edit view mirroring the outer card structure
 */
export function KitchenRecipeSection({
  isAdmin = false,
  menuItems,
  ingredientPool = [],
  onUpsertDishRecipe,
}: KitchenRecipeSectionProps): React.JSX.Element {
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [submittedQuery, setSubmittedQuery] = useState<string>("");
  const [stationFilter, setStationFilter] = useState<"ALL" | KitchenStation>(
    "ALL",
  );
  const [page, setPage] = useState<number>(1);

  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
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

  const cleanQuery = submittedQuery.trim().toLowerCase();
  const filteredDishes = menuItems.filter((item) => {
    const matchStation =
      stationFilter === "ALL" || item.station === stationFilter;
    const matchQuery =
      cleanQuery.length === 0 || item.name.toLowerCase().includes(cleanQuery);
    return matchStation && matchQuery;
  });

  const totalItems = filteredDishes.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RECIPES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * RECIPES_PER_PAGE;
  const pagedDishes = filteredDishes.slice(
    sliceStart,
    sliceStart + RECIPES_PER_PAGE,
  );

  const stations: readonly {
    /** Station filter key. */
    readonly id: "ALL" | KitchenStation;
    /** Display label. */
    readonly label: string;
  }[] = [
    { id: "ALL", label: "Tất cả trạm" },
    { id: "HOT_POT", label: "Bếp Nóng" },
    { id: "COLD_PREP", label: "Bếp Lạnh" },
    { id: "BAR", label: "Quầy Bar" },
  ];

  /** Submits typed keyword to filter recipes. */
  function handleSubmitSearch(): void {
    setSubmittedQuery(draftQuery);
    setPage(1);
  }

  /** Clears both draft and submitted search keywords. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
    setPage(1);
  }

  /** Opens full-screen editor either empty (Create) or prefilled (Edit). */
  function openEditor(dish?: MenuItem): void {
    setFormError("");
    setNameError("");
    if (dish) {
      setEditingId(dish.id);
      setDishName(dish.name);
      setDishCategory(dish.category);
      setDishStation(dish.station);
      setDishDesc(dish.description);
      setDishImageUrl(dish.imageUrl ?? "");
      setDraftBom(
        dish.bom.map((b) => ({
          ingredientId: b.ingredientId,
          quantityText: String(b.baseQuantity),
        })),
      );
      setDraftSteps(resolveEffectiveSopSteps(dish));
      setDraftModifiers(
        dish.modifiers.map((m) => ({
          id: m.id,
          name: m.name,
          factorText: String(m.quantityFactor),
          priceText: String(m.additionalPrice),
        })),
      );
    } else {
      setEditingId(undefined);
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
        { id: "MOD-2", name: "Phần lớn", factorText: "1.4", priceText: "45000" },
      ]);
    }
    setEditorOpen(true);
  }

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
  function handleSave(): void {
    if (!onUpsertDishRecipe) {
      return;
    }
    if (dishName.trim().length === 0) {
      setNameError("Vui lòng nhập tên món ăn.");
      return;
    }
    const editingTarget = editingId
      ? menuItems.find((m) => m.id === editingId)
      : undefined;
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
      const fallbackBom = editingTarget?.bom.find(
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
    const ok = onUpsertDishRecipe({
      id: editingId,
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
      setEditorOpen(false);
    }
  }

  const categoryChoices = STANDARD_CATEGORIES.includes(dishCategory)
    ? STANDARD_CATEGORIES
    : [...STANDARD_CATEGORIES, dishCategory];

  if (editorOpen) {
    return (
      <Stack gap="lg">
        <InlineRow justify="between">
          <Button variant="outline" onClick={() => setEditorOpen(false)}>
            <ArrowLeft />
            Quay lại danh sách
          </Button>
          <Button onClick={handleSave}>Lưu công thức & BOM</Button>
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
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

              <Stack gap="xs">
                <Label>Ảnh thành phẩm mẫu</Label>
                <DishImagePickerBox
                  imageUrl={dishImageUrl}
                  onChange={setDishImageUrl}
                />
              </Stack>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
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
                          <div className="flex-1 min-w-0">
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
                            className="w-24 text-right tabular-nums"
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
                            <Trash2 className="size-4 text-muted-foreground" />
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
                          className="flex-1 min-w-0"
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
                          <Trash2 className="size-4 text-muted-foreground" />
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
              <CardTitle>3. Tùy chọn & Hệ số phần (Modifiers)</CardTitle>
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
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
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
                        className="flex-1 min-w-44"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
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
                      <div className="flex items-center gap-1.5 shrink-0">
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
                        <Trash2 className="size-4 text-muted-foreground" />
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

  return (
    <Card>
      <CardHeader>
        <Stack gap="md">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full">
            <div className="relative flex-1 flex items-center">
              <Search
                className={
                  "size-4 text-muted-foreground absolute left-3.5 " +
                  "pointer-events-none"
                }
              />
              <Input
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmitSearch();
                  }
                }}
                placeholder="Nhập tên món ăn cần xem công thức & định mức BOM..."
                className="h-10 rounded-full pl-9 pr-9 w-full"
              />
              {draftQuery.length > 0 || submittedQuery.length > 0 ? (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={handleClearSearch}
                  className={
                    "absolute right-3 text-muted-foreground " +
                    "hover:text-foreground cursor-pointer"
                  }
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
            <InlineRow>
              <Button size="lg" variant="secondary" onClick={handleSubmitSearch}>
                <Search />
                Tìm kiếm
              </Button>
              {isAdmin ? (
                <Button size="lg" onClick={() => openEditor()}>
                  <Plus />
                  Tạo công thức
                </Button>
              ) : null}
            </InlineRow>
          </div>

          <InlineRow>
            {stations.map((st) => (
              <Button
                key={st.id}
                size="sm"
                variant={stationFilter === st.id ? "default" : "outline"}
                onClick={() => {
                  setStationFilter(st.id);
                  setPage(1);
                }}
              >
                {st.label}
              </Button>
            ))}
          </InlineRow>
        </Stack>
      </CardHeader>

      <CardContent className="min-h-[520px] flex flex-col justify-between gap-6">
        {pagedDishes.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState
              icon={<BookOpen />}
              title="Không tìm thấy công thức món phù hợp"
              description="Thử chọn trạm khác hoặc đổi từ khóa tìm kiếm."
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-6">
            <GridLayout cols={2}>
              {pagedDishes.map((dish) => {
                const sopSteps = resolveEffectiveSopSteps(dish);
                return (
                  <Card key={dish.id} className="overflow-hidden py-0 gap-0">
                    <div
                      className={
                        "flex items-center gap-4 border-b " +
                        "border-border/70 p-4 bg-muted/20"
                      }
                    >
                      {dish.imageUrl ? (
                        <img
                          src={dish.imageUrl}
                          alt={dish.name}
                          className={
                            "size-20 rounded-xl object-cover shrink-0 " +
                            "border border-border/60"
                          }
                        />
                      ) : (
                        <div
                          className={
                            "size-20 rounded-xl bg-muted flex items-center " +
                            "justify-center shrink-0 text-muted-foreground"
                          }
                        >
                          <UtensilsCrossed className="size-6" />
                        </div>
                      )}
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <strong
                            className={
                              "text-base font-extrabold text-foreground " +
                              "leading-snug"
                            }
                          >
                            {dish.name}
                          </strong>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant="outline">
                              {getStationText(dish.station)}
                            </Badge>
                            {isAdmin ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditor(dish)}
                              >
                                <Pencil className="size-3.5" />
                                Sửa
                              </Button>
                            ) : null}
                          </div>
                        </div>
                        <MutedText>{dish.category}</MutedText>
                        {dish.description ? (
                          <span className="text-xs text-muted-foreground line-clamp-2">
                            {dish.description}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-4 flex flex-col gap-3">
                      <Stack gap="xs">
                        <span
                          className={
                            "text-xs font-bold uppercase tracking-wide " +
                            "text-muted-foreground"
                          }
                        >
                          1. Định lượng chuẩn (1 phần)
                        </span>
                        {dish.bom.length === 0 ? (
                          <MutedText>Chưa cấu hình định mức BOM.</MutedText>
                        ) : (
                          dish.bom.map((b) => (
                            <SurfaceBox key={b.ingredientId}>
                              <InlineRow justify="between">
                                <strong className="text-sm">
                                  {b.ingredientName}
                                </strong>
                                <MetricValue>
                                  {b.baseQuantity} {b.unit}
                                </MetricValue>
                              </InlineRow>
                            </SurfaceBox>
                          ))
                        )}
                        {dish.modifiers.length > 0 ? (
                          <MutedText>
                            Hệ số phần:{" "}
                            {dish.modifiers
                              .map((m) => `${m.name} (${m.quantityFactor}×)`)
                              .join(" · ")}
                          </MutedText>
                        ) : null}
                      </Stack>

                      <div
                        className={
                          "border-t border-border/60 pt-2.5 flex flex-col gap-1"
                        }
                      >
                        <span
                          className={
                            "text-xs font-bold uppercase tracking-wide " +
                            "text-muted-foreground"
                          }
                        >
                          2. Quy trình chế biến & trang trí mẫu
                        </span>
                        {sopSteps.map((step, idx) => (
                          <span
                            key={`${dish.id}-step-${idx + 1}`}
                            className="text-xs text-foreground/85 leading-relaxed"
                          >
                            {idx + 1}. {step}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </GridLayout>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
