import { useMemo, useState } from "react";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import { LargeTabsBox } from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
  ShelfLifeLabel,
  Supplier,
} from "@/src/types/restaurant";

import { ShelfLifeLabelsCard } from "./ShelfLifeLabelsCard";

import { ShelfLifeBtpDetailView } from "./sub/ShelfLifeBtpDetailView";
import { ShelfLifeBtpTableCard } from "./sub/ShelfLifeBtpTableCard";
import {
  formatDefaultBtpCode,
  formatNvlCode,
  formatShelfLifeDuration,
  fromHours,
  normalizeImageUrl,
  normalizeNvlUnit,
  normalizeStorageTemp,
  resolveSupplierInfo,
  type ShelfLifeTimeUnit,
  stripStorageTempUnit,
  toHours,
} from "./sub/shelfLifeMetaHelpers";
export type { ShelfLifeTimeUnit } from "./sub/shelfLifeMetaHelpers";
import { ShelfLifeNvlDetailView } from "./sub/ShelfLifeNvlDetailView";
import { ShelfLifeNvlTableCard } from "./sub/ShelfLifeNvlTableCard";

const PAGE_SIZE = 20;

/** Props for Shelf-Life Rules, Primary Expiry Governance & Label Designer. */
export interface InventoryShelfLifeSectionProps {
  readonly isAdmin: boolean;
  readonly branchIngredients: readonly Ingredient[];
  readonly suppliers?: readonly Supplier[];
  readonly prepTemplates: readonly PrepTemplate[];
  readonly onUpdatePostOpenHours: (
    ingId: string,
    hours: number,
    primaryExpiryDate?: string,
    storageCondition?: string,
    extra?: {
      readonly isActive?: boolean;
      readonly specification?: string;
      readonly usageInstructions?: string;
      readonly imageUrl?: string;
    },
  ) => void;
  readonly onUpsertPrepTemplate: (payload: {
    readonly id?: string;
    readonly code?: string;
    readonly name: string;
    readonly sourceIngredientId?: string;
    readonly unit: string;
    readonly prepShelfLifeHours: number;
    readonly storageCondition?: string;
    readonly isActive?: boolean;
  }) => void;
  readonly labelTemplateConfig?: LabelTemplateConfig;
  readonly onSaveLabelTemplateConfig?: (config: LabelTemplateConfig) => void;
  readonly shelfLifeLabels?: readonly ShelfLifeLabel[];
  readonly canApproveDisposal?: boolean;
  readonly actorName?: string;
  readonly onRefreshLabels?: () => void;
}

// Helpers extracted to ./sub/shelfLifeMetaHelpers

/**
 * Renders Shelf-Life Rules Governance tabs (NVL, BTP, Labels) backed by
 * PostgreSQL.
 */
export function InventoryShelfLifeSection({
  isAdmin,
  branchIngredients,
  suppliers = [],
  prepTemplates,
  onUpdatePostOpenHours,
  onUpsertPrepTemplate,
  shelfLifeLabels = [],
  canApproveDisposal = false,
  actorName = "Quản lý / Admin",
  onRefreshLabels,
}: InventoryShelfLifeSectionProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<"nvl" | "btp" | "labels">("nvl");

  // NVL search & filter state
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [draftStatus, setDraftStatus] = useState<"ALL" | "ON" | "OFF">("ALL");
  const [draftUnit, setDraftUnit] = useState<"ALL" | "PAK" | "KG">("ALL");
  const [appliedQuery, setAppliedQuery] = useState<string>("");
  const [appliedStatus, setAppliedStatus] = useState<"ALL" | "ON" | "OFF">(
    "ALL",
  );
  const [appliedUnit, setAppliedUnit] = useState<"ALL" | "PAK" | "KG">("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);

  // BTP search & filter state
  const [btpDraftQuery, setBtpDraftQuery] = useState<string>("");
  const [btpDraftStatus, setBtpDraftStatus] = useState<"ALL" | "ON" | "OFF">(
    "ALL",
  );
  const [btpAppliedQuery, setBtpAppliedQuery] = useState<string>("");
  const [btpAppliedStatus, setBtpAppliedStatus] = useState<
    "ALL" | "ON" | "OFF"
  >("ALL");
  const [btpCurrentPage, setBtpCurrentPage] = useState<number>(1);

  // NVL detail view state
  const [detailIng, setDetailIng] = useState<Ingredient | null>(null);
  const [detailHoursInput, setDetailHoursInput] = useState<string>("48");
  const [detailTimeUnit, setDetailTimeUnit] =
    useState<ShelfLifeTimeUnit>("HOUR");
  const [detailExpiryInput, setDetailExpiryInput] = useState<string>("");
  const [detailStorageInput, setDetailStorageInput] = useState<string>("0–5");
  const [detailIsActive, setDetailIsActive] = useState<boolean>(true);
  const [detailSpecInput, setDetailSpecInput] = useState<string>("");
  const [detailUsageInput, setDetailUsageInput] = useState<string>("");
  const [detailImageInput, setDetailImageInput] = useState<string>("");
  const [detailError, setDetailError] = useState<string>("");

  // BTP detail / create view state
  const [btpDetailOpen, setBtpDetailOpen] = useState<boolean>(false);
  const [editingBtpId, setEditingBtpId] = useState<string | null>(null);
  const [btpCodeInput, setBtpCodeInput] = useState<string>("");
  const [btpNameInput, setBtpNameInput] = useState<string>("");
  const [btpIsActive, setBtpIsActive] = useState<boolean>(true);
  const [btpHoursInput, setBtpHoursInput] = useState<string>("");
  const [btpTimeUnit, setBtpTimeUnit] = useState<ShelfLifeTimeUnit>("HOUR");
  const [btpStorageInput, setBtpStorageInput] = useState<string>("");
  const [btpErrors, setBtpErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const enrichedRows = useMemo(() => {
    return branchIngredients.map((ing) => {
      const nvlCode = formatNvlCode(ing.id);
      const unitLabel = normalizeNvlUnit(ing.unit);
      const supplier = resolveSupplierInfo(ing, suppliers);
      const isActive = ing.isActive !== false;
      return {
        ing,
        nvlCode,
        unitLabel,
        supplierCode: supplier.code,
        supplierName: supplier.name,
        isActive,
      };
    });
  }, [branchIngredients, suppliers]);

  const filteredRows = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    return enrichedRows.filter((row) => {
      if (appliedStatus === "ON" && !row.isActive) return false;
      if (appliedStatus === "OFF" && row.isActive) return false;
      if (appliedUnit !== "ALL" && row.unitLabel !== appliedUnit) return false;
      if (!q) return true;
      return (
        row.nvlCode.toLowerCase().includes(q) ||
        row.ing.name.toLowerCase().includes(q) ||
        row.supplierCode.toLowerCase().includes(q) ||
        row.supplierName.toLowerCase().includes(q)
      );
    });
  }, [enrichedRows, appliedQuery, appliedStatus, appliedUnit]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const enrichedBtpRows = useMemo(() => {
    return prepTemplates.map((tpl) => {
      const defaultCode = formatDefaultBtpCode(tpl.id);
      const btpCode = tpl.code?.trim() || defaultCode;
      const isActive = tpl.isActive !== false;
      return { tpl, btpCode, defaultCode, isActive };
    });
  }, [prepTemplates]);

  const filteredBtpRows = useMemo(() => {
    const q = btpAppliedQuery.trim().toLowerCase();
    return enrichedBtpRows.filter((row) => {
      if (btpAppliedStatus === "ON" && !row.isActive) return false;
      if (btpAppliedStatus === "OFF" && row.isActive) return false;
      if (!q) return true;
      return (
        row.btpCode.toLowerCase().includes(q) ||
        row.tpl.name.toLowerCase().includes(q)
      );
    });
  }, [enrichedBtpRows, btpAppliedQuery, btpAppliedStatus]);

  const btpTotalPages = Math.max(
    1,
    Math.ceil(filteredBtpRows.length / PAGE_SIZE),
  );
  const btpSafePage = Math.min(btpCurrentPage, btpTotalPages);
  const paginatedBtpRows = useMemo(() => {
    const start = (btpSafePage - 1) * PAGE_SIZE;
    return filteredBtpRows.slice(start, start + PAGE_SIZE);
  }, [filteredBtpRows, btpSafePage]);

  function handleApplySearch(e?: React.FormEvent): void {
    if (e) e.preventDefault();
    setAppliedQuery(draftQuery);
    setAppliedStatus(draftStatus);
    setAppliedUnit(draftUnit);
    setCurrentPage(1);
  }

  function handleApplyBtpSearch(e?: React.FormEvent): void {
    if (e) e.preventDefault();
    setBtpAppliedQuery(btpDraftQuery);
    setBtpAppliedStatus(btpDraftStatus);
    setBtpCurrentPage(1);
  }

  function openNvlDetail(ing: Ingredient): void {
    const parsed = fromHours(ing.openedShelfLifeHours ?? 48);
    setDetailIng(ing);
    setDetailHoursInput(parsed.value);
    setDetailTimeUnit(parsed.unit);
    setDetailExpiryInput(ing.primaryExpiryDate ?? "");
    setDetailStorageInput(
      stripStorageTempUnit(ing.storageCondition ?? "0–5°C"),
    );
    setDetailIsActive(ing.isActive !== false);
    setDetailSpecInput(ing.specification ?? "");
    setDetailUsageInput(ing.usageInstructions ?? "");
    setDetailImageInput(ing.imageUrl ?? "");
    setDetailError("");
  }

  function handleConfirmDetailSave(): void {
    if (!detailIng) return;
    const rawNum = Number(detailHoursInput);
    if (
      detailHoursInput.trim().length === 0 ||
      Number.isNaN(rawNum) ||
      rawNum <= 0
    ) {
      setDetailError("Vui lòng nhập thời gian chuẩn sau khui hợp lệ (> 0).");
      return;
    }

    onUpdatePostOpenHours(
      detailIng.id,
      toHours(rawNum, detailTimeUnit),
      detailExpiryInput,
      normalizeStorageTemp(detailStorageInput),
      {
        isActive: detailIsActive,
        specification: detailSpecInput.trim(),
        usageInstructions: detailUsageInput.trim(),
        imageUrl: normalizeImageUrl(detailImageInput),
      },
    );
    setDetailIng(null);
  }

  function openBtpDetail(existing?: PrepTemplate): void {
    if (existing) {
      const parsed = fromHours(existing.prepShelfLifeHours);
      setEditingBtpId(existing.id);
      setBtpCodeInput(existing.code ?? "");
      setBtpNameInput(existing.name);
      setBtpIsActive(existing.isActive !== false);
      setBtpHoursInput(parsed.value);
      setBtpTimeUnit(parsed.unit);
      setBtpStorageInput(stripStorageTempUnit(existing.storageCondition));
    } else {
      setEditingBtpId(null);
      setBtpCodeInput("");
      setBtpNameInput("");
      setBtpIsActive(true);
      setBtpHoursInput("");
      setBtpTimeUnit("HOUR");
      setBtpStorageInput("0–5");
    }
    setBtpErrors(new Map<string, string>());
    setBtpDetailOpen(true);
  }

  function handleConfirmBtpSave(): void {
    const nextErrors = new Map<string, string>();
    if (btpNameInput.trim().length === 0) {
      nextErrors.set("name", "Vui lòng nhập tên bán thành phẩm.");
    }
    if (btpStorageInput.trim().length === 0) {
      nextErrors.set("storage", "Vui lòng nhập nhiệt độ bảo quản.");
    }
    const rawNum = Number(btpHoursInput);
    if (
      btpHoursInput.trim().length === 0 ||
      Number.isNaN(rawNum) ||
      rawNum <= 0
    ) {
      nextErrors.set("hours", "Vui lòng nhập thời gian chuẩn (> 0).");
    }
    if (nextErrors.size > 0) {
      setBtpErrors(nextErrors);
      return;
    }

    onUpsertPrepTemplate({
      id: editingBtpId ?? undefined,
      code: btpCodeInput.trim() || undefined,
      name: btpNameInput.trim(),
      unit: "PAK",
      prepShelfLifeHours: toHours(rawNum, btpTimeUnit),
      storageCondition: normalizeStorageTemp(btpStorageInput),
      isActive: btpIsActive,
    });
    setBtpDetailOpen(false);
  }

  const activeDetailRow = detailIng
    ? (enrichedRows.find((r) => r.ing.id === detailIng.id) ?? null)
    : null;

  const activeBtpRow = editingBtpId
    ? (enrichedBtpRows.find((r) => r.tpl.id === editingBtpId) ?? null)
    : null;

  if (detailIng && activeDetailRow) {
    return (
      <ShelfLifeNvlDetailView
        ingredient={detailIng}
        nvlCode={activeDetailRow.nvlCode}
        unitLabel={activeDetailRow.unitLabel}
        supplierCode={activeDetailRow.supplierCode}
        supplierName={activeDetailRow.supplierName}
        isAdmin={isAdmin}
        isActive={detailIsActive}
        onIsActiveChange={setDetailIsActive}
        expiryInput={detailExpiryInput}
        onExpiryChange={setDetailExpiryInput}
        hoursInput={detailHoursInput}
        onHoursChange={(val) => {
          setDetailHoursInput(val);
          setDetailError("");
        }}
        timeUnit={detailTimeUnit}
        onTimeUnitChange={setDetailTimeUnit}
        storageInput={detailStorageInput}
        onStorageChange={setDetailStorageInput}
        specificationInput={detailSpecInput}
        onSpecificationChange={setDetailSpecInput}
        usageInput={detailUsageInput}
        onUsageChange={setDetailUsageInput}
        imageUrlInput={detailImageInput}
        onImageUrlChange={setDetailImageInput}
        errorMessage={detailError}
        formattedDuration={formatShelfLifeDuration(
          detailIng.openedShelfLifeHours ?? 48,
        )}
        onBack={() => setDetailIng(null)}
        onConfirmSave={handleConfirmDetailSave}
      />
    );
  }

  if (btpDetailOpen) {
    return (
      <ShelfLifeBtpDetailView
        isNew={editingBtpId === null}
        isAdmin={isAdmin}
        codeInput={btpCodeInput}
        onCodeChange={setBtpCodeInput}
        defaultCodeHint={activeBtpRow?.defaultCode ?? "BTP-AUTO"}
        nameInput={btpNameInput}
        onNameChange={(val) => {
          setBtpNameInput(val);
          setBtpErrors((p) => {
            const n = new Map(p);
            n.delete("name");
            return n;
          });
        }}
        isActive={btpIsActive}
        updatedAt={activeBtpRow?.tpl.updatedAt}
        onIsActiveChange={setBtpIsActive}
        hoursInput={btpHoursInput}
        onHoursChange={(val) => {
          setBtpHoursInput(val);
          setBtpErrors((p) => {
            const n = new Map(p);
            n.delete("hours");
            return n;
          });
        }}
        timeUnit={btpTimeUnit}
        onTimeUnitChange={setBtpTimeUnit}
        storageInput={btpStorageInput}
        onStorageChange={(val) => {
          setBtpStorageInput(val);
          setBtpErrors((p) => {
            const n = new Map(p);
            n.delete("storage");
            return n;
          });
        }}
        formattedDuration={formatShelfLifeDuration(
          activeBtpRow?.tpl.prepShelfLifeHours ?? 24,
        )}
        formattedStorage={activeBtpRow?.tpl.storageCondition || "0–5°C"}
        errors={btpErrors}
        onBack={() => setBtpDetailOpen(false)}
        onConfirmSave={handleConfirmBtpSave}
      />
    );
  }

  return (
    <LargeTabsBox>
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          if (v === "nvl" || v === "btp" || v === "labels") setActiveTab(v);
        }}
      >
        <div className="flex justify-center">
          <div
            className={
              "bg-card flex flex-wrap items-center justify-center " +
              "gap-1.5 rounded-full border p-1 shadow-xs"
            }
          >
            <button
              type="button"
              onClick={() => setActiveTab("nvl")}
              className={
                "inline-flex h-9 items-center rounded-full px-4 " +
                "cursor-pointer text-xs font-bold transition-all sm:text-sm " +
                (activeTab === "nvl"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Nguyên vật liệu (NVL)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("btp")}
              className={
                "inline-flex h-9 items-center rounded-full px-4 " +
                "cursor-pointer text-xs font-bold transition-all sm:text-sm " +
                (activeTab === "btp"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Bán thành phẩm (BTP)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("labels")}
              className={
                "inline-flex h-9 items-center rounded-full px-4 " +
                "cursor-pointer text-xs font-bold transition-all sm:text-sm " +
                (activeTab === "labels"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Tem Date & Duyệt hủy ({shelfLifeLabels.length})
            </button>
          </div>
        </div>

        <TabsContent value="nvl">
          <ShelfLifeNvlTableCard
            draftQuery={draftQuery}
            onDraftQueryChange={setDraftQuery}
            draftUnit={appliedUnit}
            onDraftUnitChange={(val) => {
              setDraftUnit(val);
              setAppliedUnit(val);
              setCurrentPage(1);
            }}
            draftStatus={appliedStatus}
            onDraftStatusChange={(val) => {
              setDraftStatus(val);
              setAppliedStatus(val);
              setCurrentPage(1);
            }}
            onSubmitSearch={handleApplySearch}
            rows={paginatedRows}
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onSelectRow={openNvlDetail}
          />
        </TabsContent>

        <TabsContent value="btp">
          <ShelfLifeBtpTableCard
            isAdmin={isAdmin}
            draftQuery={btpDraftQuery}
            onDraftQueryChange={setBtpDraftQuery}
            draftStatus={btpAppliedStatus}
            onDraftStatusChange={(val) => {
              setBtpDraftStatus(val);
              setBtpAppliedStatus(val);
              setBtpCurrentPage(1);
            }}
            onSubmitSearch={handleApplyBtpSearch}
            rows={paginatedBtpRows}
            currentPage={btpSafePage}
            totalPages={btpTotalPages}
            onPageChange={setBtpCurrentPage}
            onSelectRow={openBtpDetail}
            onCreateNew={() => openBtpDetail()}
          />
        </TabsContent>

        <TabsContent value="labels">
          <ShelfLifeLabelsCard
            labels={shelfLifeLabels}
            canApproveDisposal={canApproveDisposal}
            canCancelAdmin={isAdmin}
            actorName={actorName}
            onRefresh={() => onRefreshLabels?.()}
          />
        </TabsContent>
      </Tabs>
    </LargeTabsBox>
  );
}
