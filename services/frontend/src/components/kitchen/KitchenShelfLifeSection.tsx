import { Clock, Printer, Search, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import {
  EmptyState,
  InlineRow,
  PaginationBar,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
  Supplier,
} from "@/src/types/restaurant";
import { ShelfLifeBtpDetailView } from "@/src/components/inventory/sub/ShelfLifeBtpDetailView";
import { KitchenSelectedLabelsCard } from "./KitchenSelectedLabelsCard";
import { ShelfLifeNvlDetailView } from "@/src/components/inventory/sub/ShelfLifeNvlDetailView";
import {
  formatDefaultBtpCode,
  formatNvlCode,
  formatShelfLifeDuration,
  normalizeNvlUnit,
  resolveSupplierInfo,
} from "@/src/components/inventory/sub/shelfLifeMetaHelpers";
import {
  generatePrintHtml,
  printViaIframe,
} from "./kitchenPrintHelpers";
import { renderDetailView } from "./kitchenDetailViews";

/** Props for Kitchen Shelf-Life thermal printing workstation. */
export interface KitchenShelfLifeSectionProps {
  /** Active branch raw ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Optional supplier catalog for resolving Mã NCC & Tên NCC in detail view. */
  readonly suppliers?: readonly Supplier[];
  /** Standardized semi-finished prep templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Thermal label layout & content settings governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
}

import {
  formatDateTimeVn,
  formatDateVn,
} from "@/src/components/inventory/inventoryHelpers";
import {
  computePreviewExpiryIso,
  DEFAULT_LABEL_CONFIG,
  KitchenShelfLifeModals,
  type PreviewLabelDraft,
} from "./KitchenShelfLifeModals";
import { KitchenSearchResultsTable } from "./KitchenSearchResultsTable";

const ITEMS_PER_PAGE = 7;

/**
 * Kitchen Shelf-Life & Thermal Label workstation:
 *
 * - Clean pill switcher for NVL and BTP modes
 * - Submit-based search bar (press Enter or click Tìm kiếm)
 * - Click product row to inspect date rules; tick checkboxes to print
 * - Thermal print preview respecting Admin label layout & qty stepper
 */
export function KitchenShelfLifeSection({
  branchIngredients,
  suppliers = [],
  prepTemplates,
  labelTemplateConfig,
}: KitchenShelfLifeSectionProps): React.JSX.Element {
  const activeConfig = labelTemplateConfig ?? DEFAULT_LABEL_CONFIG;

  const [mode, setMode] = useState<"RAW" | "PREP">("RAW");
  const [draftQuery, setDraftQuery] = useState<string>("");
  const [submittedQuery, setSubmittedQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set<string>(),
  );
  const [printCounts, setPrintCounts] = useState<Map<string, number>>(
    () => new Map<string, number>(),
  );
  const [batchError, setBatchError] = useState<string>("");

  const [detailTarget, setDetailTarget] = useState<{
    /** Selected product mode. */
    readonly kind: "RAW" | "PREP";
    /** Selected ingredient or template identifier. */
    readonly id: string;
  } | null>(null);
  const [previewDrafts, setPreviewDrafts] = useState<
    readonly PreviewLabelDraft[]
  >([]);

  const cleanQuery = submittedQuery.trim().toLowerCase();
  const hasQuery = cleanQuery.length > 0;
  const activeRaw = branchIngredients.filter((i) => i.isActive !== false);
  const activePrep = prepTemplates.filter((t) => t.isActive !== false);
  const filteredRaw = hasQuery
    ? activeRaw.filter((i) => {
        const sup = resolveSupplierInfo(i, suppliers);
        return (
          i.name.toLowerCase().includes(cleanQuery) ||
          formatNvlCode(i.id).toLowerCase().includes(cleanQuery) ||
          sup.code.toLowerCase().includes(cleanQuery) ||
          sup.name.toLowerCase().includes(cleanQuery)
        );
      })
    : activeRaw;
  const filteredPrep = hasQuery
    ? activePrep.filter((t) => {
        const code = (
          t.code?.trim() || formatDefaultBtpCode(t.id)
        ).toLowerCase();
        return (
          t.name.toLowerCase().includes(cleanQuery) ||
          code.includes(cleanQuery) ||
          t.sourceIngredientName.toLowerCase().includes(cleanQuery)
        );
      })
    : activePrep;

  const totalItems = mode === "RAW" ? filteredRaw.length : filteredPrep.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * ITEMS_PER_PAGE;
  const pagedRaw = filteredRaw.slice(sliceStart, sliceStart + ITEMS_PER_PAGE);
  const pagedPrep = filteredPrep.slice(sliceStart, sliceStart + ITEMS_PER_PAGE);

  /** Switches between NVL and BTP modes while resetting page & selection. */
  function handleSwitchMode(nextMode: "RAW" | "PREP"): void {
    setMode(nextMode);
    setPage(1);
    setSelectedIds(new Set<string>());
    setBatchError("");
  }

  /** Submits the typed search keyword to filter matching items. */
  function handleSubmitSearch(): void {
    setSubmittedQuery(draftQuery);
    setPage(1);
  }

  /** Clears both draft and submitted search queries. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
    setPage(1);
  }

  /** Toggles checkbox selection on right side without opening detail modal. */
  function toggleSelect(id: string): void {
    setBatchError("");
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  /** Updates number of thermal labels to print for one stamped item. */
  function updatePrintCount(labelId: string, count: number): void {
    const safeCount = Number.isNaN(count)
      ? 1
      : Math.max(1, Math.min(20, Math.round(count)));
    setPrintCounts((prev) => {
      const next = new Map(prev);
      next.set(labelId, safeCount);
      return next;
    });
  }

  /** Opens thermal print preview for selected item IDs without committing yet. */
  function openPrintPreview(
    targetMode: "RAW" | "PREP",
    ids: readonly string[],
  ): void {
    const nowIso = new Date().toISOString();
    const drafts: PreviewLabelDraft[] = [];
    for (const id of ids) {
      if (targetMode === "RAW") {
        const ing = branchIngredients.find((i) => i.id === id);
        if (!ing) {
          continue;
        }
        const hours = ing.openedShelfLifeHours ?? 48;
        drafts.push({
          id: ing.id,
          kind: "RAW",
          itemName: ing.name,
          unit: ing.unit,
          shelfLifeHours: hours,
          primaryExpiryDate: ing.primaryExpiryDate,
          storageCondition:
            ing.storageCondition || activeConfig.storageNote || "0–5°C",
          startedAt: nowIso,
          effectiveExpiryAt: computePreviewExpiryIso(
            hours,
            ing.primaryExpiryDate,
            nowIso,
          ),
        });
      } else {
        const tpl = prepTemplates.find((t) => t.id === id);
        if (!tpl) {
          continue;
        }
        drafts.push({
          id: tpl.id,
          kind: "PREP",
          itemName: tpl.name,
          unit: tpl.unit,
          shelfLifeHours: tpl.prepShelfLifeHours,
          storageCondition:
            tpl.storageCondition || activeConfig.storageNote || "0–5°C",
          startedAt: nowIso,
          effectiveExpiryAt: computePreviewExpiryIso(
            tpl.prepShelfLifeHours,
            undefined,
            nowIso,
          ),
        });
      }
    }

    setBatchError("");
    if (drafts.length > 0) {
      const initialCounts = new Map<string, number>();
      for (const d of drafts) {
        initialCounts.set(d.id, 1);
      }
      setPrintCounts(initialCounts);
      setPreviewDrafts(drafts);
    }
  }

  /** Updates opened/prepared time (HH:mm) for one draft and recomputes HSD. */
  function handleUpdateStartedTime(labelId: string, hhmm: string): void {
    const parts = hhmm.split(":");
    if (parts.length !== 2) return;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (Number.isNaN(h) || Number.isNaN(m)) return;
    setPreviewDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== labelId) return d;
        const dt = new Date(d.startedAt);
        dt.setHours(h, m, 0, 0);
        const nextStartIso = dt.toISOString();
        return {
          ...d,
          startedAt: nextStartIso,
          effectiveExpiryAt: computePreviewExpiryIso(
            d.shelfLifeHours,
            d.primaryExpiryDate,
            nextStartIso,
          ),
        };
      }),
    );
  }

  /** Prints clean standalone HTML stickers: 1 sticker centered per page. */
  function handleConfirmPrint(): void {
    const html = generatePrintHtml(previewDrafts, printCounts, activeConfig);
    printViaIframe(html);

    setBatchError("");
    setSelectedIds(new Set<string>());
    setPreviewDrafts([]);
  }

  const detailIng =
    detailTarget?.kind === "RAW"
      ? branchIngredients.find((i) => i.id === detailTarget.id)
      : undefined;
  const detailPrep =
    detailTarget?.kind === "PREP"
      ? prepTemplates.find((t) => t.id === detailTarget.id)
      : undefined;

  if (detailTarget?.kind === "RAW" && detailIng) {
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
        onBack={() => setDetailTarget(null)}
        onConfirmSave={() => {}}
      />
    );
  }

  if (detailTarget?.kind === "PREP" && detailPrep) {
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
        formattedDuration={formatShelfLifeDuration(
          detailPrep.prepShelfLifeHours,
        )}
        formattedStorage={detailPrep.storageCondition || "0–5°C"}
        errors={new Map<string, string>()}
        onBack={() => setDetailTarget(null)}
        onConfirmSave={() => {}}
      />
    );
  }

  const selectedSummaryItems =
    mode === "RAW"
      ? activeRaw
          .filter((i) => selectedIds.has(i.id))
          .map((i) => ({
            id: i.id,
            code: formatNvlCode(i.id),
            name: i.name,
            durationLabel: formatShelfLifeDuration(
              i.openedShelfLifeHours ?? 48,
            ),
            storageCondition: i.storageCondition || "0–5°C",
          }))
      : activePrep
          .filter((t) => selectedIds.has(t.id))
          .map((t) => ({
            id: t.id,
            code: t.code?.trim() || formatDefaultBtpCode(t.id),
            name: t.name,
            durationLabel: formatShelfLifeDuration(t.prepShelfLifeHours),
            storageCondition: t.storageCondition || "0–5°C",
          }));
  return (
    <>
      <Stack gap="lg">
        <div className="flex items-center justify-center">
          <div
            className={
              "border-border inline-flex items-center rounded-full border " +
              "bg-card p-1 shadow-xs"
            }
          >
            <button
              type="button"
              onClick={() => handleSwitchMode("RAW")}
              className={
                "inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm " +
                "cursor-pointer font-semibold transition-all " +
                (mode === "RAW"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Nguyên vật liệu (NVL)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("PREP")}
              className={
                "inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm " +
                "cursor-pointer font-semibold transition-all " +
                (mode === "PREP"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              Bán thành phẩm (BTP)
            </button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex flex-1 items-center">
                <Search
                  className={
                    "text-muted-foreground absolute left-3.5 size-4 " +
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
                  placeholder={
                    mode === "RAW"
                      ? "Nhập tên nguyên vật liệu rồi bấm Tìm kiếm..."
                      : "Nhập tên bán thành phẩm rồi bấm Tìm kiếm..."
                  }
                  className="h-11 rounded-full pr-9 pl-10"
                />
                {draftQuery.length > 0 || submittedQuery.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={handleClearSearch}
                    className={
                      "text-muted-foreground absolute right-3 " +
                      "hover:text-foreground cursor-pointer"
                    }
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>

              <InlineRow>
                <Button
                  size="lg"
                  variant="default"
                  onClick={handleSubmitSearch}
                >
                  <Search />
                  Tìm kiếm
                </Button>
                <Button
                  size="lg"
                  disabled={selectedIds.size === 0}
                  onClick={() =>
                    openPrintPreview(mode, Array.from(selectedIds))
                  }
                >
                  <Printer />
                  In tem
                  {selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
                </Button>
              </InlineRow>
            </div>

            {batchError.length > 0 ? (
              <p className="text-destructive mt-2 text-xs font-medium">
                {batchError}
              </p>
            ) : null}
          </CardHeader>

          <CardContent className="flex min-h-[440px] flex-col justify-between">
            {totalItems === 0 ? (
              <div className="flex flex-1 items-center justify-center">
                <EmptyState
                  icon={<Clock />}
                  title="Không tìm thấy sản phẩm phù hợp"
                  description="Thử từ khóa khác hoặc chuyển sang nhóm còn lại."
                />
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <KitchenSearchResultsTable
                  mode={mode}
                  rawItems={pagedRaw}
                  prepItems={pagedPrep}
                  suppliers={suppliers}
                  selectedIds={selectedIds}
                  onInspect={(kind, id) => setDetailTarget({ kind, id })}
                  onToggle={toggleSelect}
                />
                <PaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </CardContent>
        </Card>
        <KitchenSelectedLabelsCard
          items={selectedSummaryItems}
          onRemove={toggleSelect}
        />
      </Stack>
      <KitchenShelfLifeModals
        detailTarget={null}
        onCloseDetail={() => setDetailTarget(null)}
        detailIng={detailIng}
        detailPrep={detailPrep}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        previewDrafts={previewDrafts}
        onClosePreview={() => setPreviewDrafts([])}
        printCounts={printCounts}
        onUpdatePrintCount={updatePrintCount}
        onUpdateStartedTime={handleUpdateStartedTime}
        activeConfig={activeConfig}
        onConfirmPrint={handleConfirmPrint}
      />
    </>
  );
}
