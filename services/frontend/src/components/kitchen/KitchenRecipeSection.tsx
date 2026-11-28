import { useState } from "react";

import type {
  BomItem,
  ItemModifier,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";
import { KitchenRecipeEditorView } from "./KitchenRecipeEditorView";
import {
  type DraftBomRow,
  type DraftModifierRow,
  type KitchenRecipeSectionProps,
  resolveEffectiveSopSteps,
  STANDARD_CATEGORIES,
  type UpsertDishRecipePayload,
} from "./KitchenRecipeHelpers";
import { KitchenRecipeListView } from "./KitchenRecipeListView";

export type { KitchenRecipeSectionProps, UpsertDishRecipePayload };
/** Renders the kitchen recipe management section. */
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
  }

  /** Clears both draft and submitted search keywords. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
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
        {
          id: "MOD-2",
          name: "Phần lớn",
          factorText: "1.4",
          priceText: "45000",
        },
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
  async function handleSave(): Promise<void> {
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
    const ok = await onUpsertDishRecipe({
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
      <KitchenRecipeEditorView
        editingId={editingId}
        dishName={dishName}
        setDishName={setDishName}
        dishCategory={dishCategory}
        setDishCategory={setDishCategory}
        dishStation={dishStation}
        setDishStation={setDishStation}
        dishDesc={dishDesc}
        setDishDesc={setDishDesc}
        dishImageUrl={dishImageUrl}
        setDishImageUrl={setDishImageUrl}
        draftBom={draftBom}
        setDraftBom={setDraftBom}
        draftSteps={draftSteps}
        setDraftSteps={setDraftSteps}
        draftModifiers={draftModifiers}
        setDraftModifiers={setDraftModifiers}
        formError={formError}
        setFormError={setFormError}
        nameError={nameError}
        setNameError={setNameError}
        categoryChoices={categoryChoices}
        ingredientPool={ingredientPool}
        onClose={() => setEditorOpen(false)}
        onAddBomRow={handleAddBomRow}
        onSave={handleSave}
      />
    );
  }

  return (
    <KitchenRecipeListView
      isAdmin={isAdmin}
      draftQuery={draftQuery}
      setDraftQuery={setDraftQuery}
      submittedQuery={submittedQuery}
      handleSubmitSearch={handleSubmitSearch}
      handleClearSearch={handleClearSearch}
      openEditor={openEditor}
      stations={stations}
      stationFilter={stationFilter}
      setStationFilter={setStationFilter}
      pagedDishes={filteredDishes}
    />
  );
}
