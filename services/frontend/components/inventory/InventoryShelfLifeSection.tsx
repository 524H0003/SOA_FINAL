import { useState } from "react";

import {
  ShelfLifeRulesTab,
  LabelTemplateTab,
} from "./InventoryShelfLifeLabelTab";
import { InventoryShelfLifeRuleDialog } from "./InventoryShelfLifeRuleDialog";
import { InventoryShelfLifePrepDialog } from "./InventoryShelfLifePrepDialog";
import {
  LargeTabsBox,
  ScrollRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

/** Props for Shelf-Life Rules, Primary Expiry Governance & Label Designer. */
export interface InventoryShelfLifeSectionProps {
  /** Whether current user belongs to Admin/HTTT governance role. */
  readonly isAdmin: boolean;
  /** Active branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized prep batch templates. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Admin updates standard post-open hours and optional primary expiry date. */
  readonly onUpdatePostOpenHours: (
    ingId: string,
    hours: number,
    primaryExpiryDate?: string,
  ) => void;
  /** Admin creates or updates a standardized prep batch template. */
  readonly onUpsertPrepTemplate: (payload: {
    /** Existing template ID when editing. */
    readonly id?: string;
    /** Standardized prep batch name. */
    readonly name: string;
    /** Source ingredient identifier. */
    readonly sourceIngredientId: string;
    /** Output batch unit. */
    readonly unit: string;
    /** Standard post-prep shelf-life hours. */
    readonly prepShelfLifeHours: number;
  }) => void;
  /** Thermal label layout configuration governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Admin updates the thermal label layout configuration. */
  readonly onSaveLabelTemplateConfig?: (config: LabelTemplateConfig) => void;
}

/** Renders Shelf-Life Rules Governance & Thermal Label Designer tabs. */
export function InventoryShelfLifeSection({
  isAdmin,
  branchIngredients,
  prepTemplates,
  onUpdatePostOpenHours,
  onUpsertPrepTemplate,
  labelTemplateConfig,
  onSaveLabelTemplateConfig,
}: InventoryShelfLifeSectionProps): React.JSX.Element {
  const [ruleModalIng, setRuleModalIng] = useState<Ingredient | null>(null);
  const [ruleHoursInput, setRuleHoursInput] = useState<string>("48");
  const [ruleExpiryInput, setRuleExpiryInput] = useState<string>("");
  const [ruleError, setRuleError] = useState<string>("");

  const [prepModalOpen, setPrepModalOpen] = useState<boolean>(false);
  const [editingPrepId, setEditingPrepId] = useState<string | null>(null);
  const [prepName, setPrepName] = useState<string>("");
  const [prepSourceId, setPrepSourceId] = useState<string>("");
  const [prepUnit, setPrepUnit] = useState<string>("Khay");
  const [prepHours, setPrepHours] = useState<string>("24");
  const [prepErrors, setPrepErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens Admin modal to edit post-open hours and primary expiry date. */
  function openRuleModal(ing: Ingredient): void {
    setRuleModalIng(ing);
    setRuleHoursInput(String(ing.openedShelfLifeHours ?? 48));
    setRuleExpiryInput(ing.primaryExpiryDate ?? "");
    setRuleError("");
  }

  /** Saves Admin post-open hours and optional primary expiry date. */
  function handleSaveRule(): void {
    if (!ruleModalIng) {
      return;
    }
    const hrs = Number(ruleHoursInput);
    if (ruleHoursInput.trim().length === 0 || Number.isNaN(hrs) || hrs <= 0) {
      setRuleError("Vui lòng nhập số giờ hợp lệ (> 0).");
      return;
    }
    onUpdatePostOpenHours(ruleModalIng.id, hrs, ruleExpiryInput);
    setRuleModalIng(null);
  }

  /** Opens Admin modal to create or edit a standardized prep batch template. */
  function openPrepModal(existing?: PrepTemplate): void {
    setEditingPrepId(existing?.id ?? null);
    setPrepName(existing?.name ?? "");
    setPrepSourceId(
      existing?.sourceIngredientId ?? branchIngredients[0]?.id ?? "",
    );
    setPrepUnit(existing?.unit ?? "Khay");
    setPrepHours(String(existing?.prepShelfLifeHours ?? 24));
    setPrepErrors(new Map<string, string>());
    setPrepModalOpen(true);
  }

  /** Validates and saves Admin prep batch template. */
  function handleSavePrepTemplate(): void {
    const nextErrors = new Map<string, string>();
    if (prepName.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên bán thành phẩm.");
    }
    if (!prepSourceId) {
      nextErrors.set("sourceId", "Vui lòng chọn nguyên liệu gốc.");
    }
    const hrs = Number(prepHours);
    if (prepHours.trim().length === 0 || Number.isNaN(hrs) || hrs <= 0) {
      nextErrors.set("hours", "Vui lòng nhập số giờ chuẩn (> 0).");
    }
    if (nextErrors.size > 0) {
      setPrepErrors(nextErrors);
      return;
    }
    onUpsertPrepTemplate({
      id: editingPrepId ?? undefined,
      name: prepName,
      sourceIngredientId: prepSourceId,
      unit: prepUnit,
      prepShelfLifeHours: hrs,
    });
    setPrepModalOpen(false);
  }

  return (
    <>
      <LargeTabsBox>
        <Tabs defaultValue="rules">
          <ScrollRow>
            <TabsList>
              <TabsTrigger value="rules">Quy chuẩn & HSD gốc</TabsTrigger>
              {isAdmin ? (
                <TabsTrigger value="template">Mẫu tem Date</TabsTrigger>
              ) : null}
            </TabsList>
          </ScrollRow>

          <TabsContent value="rules">
            <ShelfLifeRulesTab
              isAdmin={isAdmin}
              branchIngredients={branchIngredients}
              prepTemplates={prepTemplates}
              onUpdatePostOpenHours={onUpdatePostOpenHours}
              onUpsertPrepTemplate={onUpsertPrepTemplate}
              onOpenRuleModal={openRuleModal}
              onOpenPrepModal={openPrepModal}
            />
          </TabsContent>

          {isAdmin ? (
            <TabsContent value="template">
              <LabelTemplateTab
                labelTemplateConfig={labelTemplateConfig}
                onSaveLabelTemplateConfig={onSaveLabelTemplateConfig}
                branchIngredients={branchIngredients}
              />
            </TabsContent>
          ) : null}
        </Tabs>
      </LargeTabsBox>

      <InventoryShelfLifeRuleDialog
        ruleModalIng={ruleModalIng}
        setRuleModalIng={setRuleModalIng}
        ruleHoursInput={ruleHoursInput}
        setRuleHoursInput={setRuleHoursInput}
        ruleExpiryInput={ruleExpiryInput}
        setRuleExpiryInput={setRuleExpiryInput}
        ruleError={ruleError}
        setRuleError={setRuleError}
        onSaveRule={handleSaveRule}
      />

      <InventoryShelfLifePrepDialog
        prepModalOpen={prepModalOpen}
        setPrepModalOpen={setPrepModalOpen}
        editingPrepId={editingPrepId}
        prepName={prepName}
        setPrepName={setPrepName}
        prepSourceId={prepSourceId}
        setPrepSourceId={setPrepSourceId}
        prepUnit={prepUnit}
        setPrepUnit={setPrepUnit}
        prepHours={prepHours}
        setPrepHours={setPrepHours}
        prepErrors={prepErrors}
        setPrepErrors={setPrepErrors}
        branchIngredients={branchIngredients}
        onSavePrepTemplate={handleSavePrepTemplate}
      />
    </>
  );
}
