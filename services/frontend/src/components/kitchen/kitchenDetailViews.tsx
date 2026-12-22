import type {
  Ingredient,
  PrepTemplate,
  Supplier,
} from "@/src/types/restaurant";
import { ShelfLifeBtpDetailView } from "@/src/components/inventory/sub/ShelfLifeBtpDetailView";
import { ShelfLifeNvlDetailView } from "@/src/components/inventory/sub/ShelfLifeNvlDetailView";
import {
  formatDefaultBtpCode,
  formatNvlCode,
  formatShelfLifeDuration,
  normalizeNvlUnit,
  resolveSupplierInfo,
} from "@/src/components/inventory/sub/shelfLifeMetaHelpers";

interface DetailViewProps {
  readonly detailTarget: {
    readonly kind: "RAW" | "PREP";
    readonly id: string;
  } | null;
  readonly branchIngredients: readonly Ingredient[];
  readonly prepTemplates: readonly PrepTemplate[];
  readonly suppliers: readonly Supplier[];
  readonly onBack: () => void;
}

/**
 * Renders the appropriate detail view based on the selected target.
 *
 * @param props - The detail view props.
 * @returns A React element rendering the detail view, or null if no target.
 */
export function renderDetailView(
  props: DetailViewProps,
): React.JSX.Element | null {
  const { detailTarget, branchIngredients, prepTemplates, suppliers, onBack } =
    props;

  if (!detailTarget) {
    return null;
  }

  if (detailTarget.kind === "RAW") {
    const detailIng = branchIngredients.find((i) => i.id === detailTarget.id);
    if (!detailIng) {
      return null;
    }
    const sup = resolveSupplierInfo(detailIng, suppliers);
    return (
      <ShelfLifeNvlDetailView
        ingredient={detailIng}
        nvlCode={formatNvlCode(detailIng.id)}
        unitLabel={normalizeNvlUnit(detailIng.unit)}
        supplierCode={sup.code}
        supplierName={sup.name}
        isAdmin={false}
        isActive={detailIng.isActive !== false}
        onIsActiveChange={() => {}}
        expiryInput={detailIng.primaryExpiryDate ?? ""}
        onExpiryChange={() => {}}
        hoursInput={String(detailIng.openedShelfLifeHours ?? 48)}
        onHoursChange={() => {}}
        timeUnit="HOUR"
        onTimeUnitChange={() => {}}
        storageInput={detailIng.storageCondition || "0–5°C"}
        onStorageChange={() => {}}
        specificationInput={detailIng.specification ?? ""}
        onSpecificationChange={() => {}}
        usageInput={detailIng.usageInstructions ?? ""}
        onUsageChange={() => {}}
        imageUrlInput={detailIng.imageUrl ?? ""}
        onImageUrlChange={() => {}}
        errorMessage=""
        formattedDuration={formatShelfLifeDuration(
          detailIng.openedShelfLifeHours ?? 48,
        )}
        onBack={onBack}
        onConfirmSave={() => {}}
      />
    );
  }

  const detailPrep = prepTemplates.find((t) => t.id === detailTarget.id);
  if (!detailPrep) {
    return null;
  }
  const defaultCode = formatDefaultBtpCode(detailPrep.id);
  return (
    <ShelfLifeBtpDetailView
      isNew={false}
      isAdmin={false}
      codeInput={detailPrep.code ?? ""}
      onCodeChange={() => {}}
      defaultCodeHint={defaultCode}
      nameInput={detailPrep.name}
      onNameChange={() => {}}
      isActive={detailPrep.isActive !== false}
      onIsActiveChange={() => {}}
      hoursInput={String(detailPrep.prepShelfLifeHours)}
      onHoursChange={() => {}}
      timeUnit="HOUR"
      onTimeUnitChange={() => {}}
      storageInput={detailPrep.storageCondition || "0–5°C"}
      onStorageChange={() => {}}
      formattedDuration={formatShelfLifeDuration(detailPrep.prepShelfLifeHours)}
      formattedStorage={detailPrep.storageCondition || "0–5°C"}
      updatedAt={detailPrep.updatedAt}
      errors={new Map<string, string>()}
      onBack={onBack}
      onConfirmSave={() => {}}
    />
  );
}
