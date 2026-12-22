import { useState } from "react";

import { type CartItem, type MenuItem } from "@/src/types/restaurant";

/**
 * Manages dish customization modal state and draft line construction for POS.
 */
export function usePosDishPicker(
  ensureZoneAvailable: (dish: MenuItem) => boolean,
  appendDraftLine: (item: CartItem) => void,
) {
  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  const currentModifier = pickingDish?.modifiers.find(
    (m) => m.id === selectedModId,
  );
  const pickingUnitPrice =
    (pickingDish?.price ?? 0) + (currentModifier?.additionalPrice ?? 0);
  const pickingTotalPrice = pickingUnitPrice * dishQty;

  /** Adds a quick default-modifier dish to service POS draft list. */
  function handleQuickAddPos(dish: MenuItem): void {
    if (!ensureZoneAvailable(dish)) {
      return;
    }
    const mod = dish.modifiers[0];
    const modId = mod?.id ?? "DEF";
    const lineKey = `${dish.id}::${modId}::POS`;
    const price = Math.max(0, dish.price + (mod?.additionalPrice ?? 0));
    appendDraftLine({
      lineKey,
      menuItemId: dish.id,
      name: dish.name,
      station: dish.station,
      modifierId: modId,
      modifierName: mod?.name ?? "Tiêu chuẩn",
      quantityFactor: mod?.quantityFactor ?? 1,
      unitPrice: price,
      quantity: 1,
      note: "",
      imageUrl: dish.imageUrl,
    });
  }

  /** Opens dish modifier and kitchen note dialog for table order assistance. */
  function handleOpenDishDialog(dish: MenuItem): void {
    if (!ensureZoneAvailable(dish)) {
      return;
    }
    setPickingDish(dish);
    setSelectedModId(dish.modifiers[0]?.id ?? "");
    setDishNote("");
    setDishQty(1);
  }

  /** Confirms customized dish addition into the active POS draft ticket. */
  function handleConfirmCustomizeDish(): void {
    if (!pickingDish) {
      return;
    }
    const mod =
      pickingDish.modifiers.find((m) => m.id === selectedModId) ??
      pickingDish.modifiers[0];
    const modId = mod?.id ?? "DEF";
    const modName = mod?.name ?? "Tiêu chuẩn";
    const factor = mod?.quantityFactor ?? 1;
    const unitPrice = Math.max(
      0,
      pickingDish.price + (mod?.additionalPrice ?? 0),
    );
    const cleanNote = dishNote.trim();
    appendDraftLine({
      lineKey: `${pickingDish.id}::${modId}::${cleanNote || "DEF"}`,
      menuItemId: pickingDish.id,
      name: pickingDish.name,
      station: pickingDish.station,
      modifierId: modId,
      modifierName: modName,
      quantityFactor: factor,
      unitPrice,
      quantity: dishQty,
      note: cleanNote,
      imageUrl: pickingDish.imageUrl,
    });
    setPickingDish(null);
  }

  return {
    pickingDish,
    setPickingDish,
    selectedModId,
    setSelectedModId,
    dishNote,
    setDishNote,
    dishQty,
    setDishQty,
    currentModifier,
    pickingUnitPrice,
    pickingTotalPrice,
    handleQuickAddPos,
    handleOpenDishDialog,
    handleConfirmCustomizeDish,
  };
}
