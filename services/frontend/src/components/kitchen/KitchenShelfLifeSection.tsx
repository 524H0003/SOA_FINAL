import {
  Clock,
  Printer,
  Search,
  X,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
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
} from "@/src/types/restaurant";

/** Props for Kitchen Shelf-Life thermal printing workstation. */
export interface KitchenShelfLifeSectionProps {
  /** Active branch raw ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized semi-finished prep templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Thermal label layout & content settings governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
}

import { computePreviewExpiryIso, DEFAULT_LABEL_CONFIG, KitchenShelfLifeModals, KitchenShelfLifeRow, type PreviewLabelDraft } from "./KitchenShelfLifeModals";

const ITEMS_PER_PAGE = 7;

/**
 * Kitchen Shelf-Life & Thermal Label workstation:
 * - Clean pill switcher for NVL and BTP modes
 * - Submit-based search bar (press Enter or click Tìm kiếm)
 * - Click product row to inspect date rules; tick checkboxes to print
 * - Thermal print preview respecting Admin label layout & qty stepper
 */
export function KitchenShelfLifeSection({
  branchIngredients,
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
  const filteredRaw = hasQuery
    ? branchIngredients.filter((i) =>
        i.name.toLowerCase().includes(cleanQuery),
      )
    : [];
  const filteredPrep = hasQuery
    ? prepTemplates.filter(
        (t) =>
          t.name.toLowerCase().includes(cleanQuery) ||
          t.sourceIngredientName.toLowerCase().includes(cleanQuery),
      )
    : [];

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
        drafts.push({
          id: ing.id,
          kind: "RAW",
          itemName: ing.name,
          unit: ing.unit,
          startedAt: nowIso,
          effectiveExpiryAt: computePreviewExpiryIso(
            ing.openedShelfLifeHours ?? 48,
            ing.primaryExpiryDate,
          ),
        });
      } else {
        const tpl = prepTemplates.find((t) => t.id === id);
        if (!tpl) {
          continue;
        }
        const srcIng = branchIngredients.find(
          (i) => i.id === tpl.sourceIngredientId,
        );
        drafts.push({
          id: tpl.id,
          kind: "PREP",
          itemName: tpl.name,
          unit: srcIng?.unit ?? tpl.unit,
          startedAt: nowIso,
          effectiveExpiryAt: computePreviewExpiryIso(
            tpl.prepShelfLifeHours,
            srcIng?.primaryExpiryDate,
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

  /** Triggers physical thermal sticker printing without creating stock clutter. */
  function handleConfirmPrint(): void {
    setBatchError("");
    setSelectedIds(new Set<string>());
    setPreviewDrafts([]);
    window.print();
  }

  const detailIng =
    detailTarget?.kind === "RAW"
      ? branchIngredients.find((i) => i.id === detailTarget.id)
      : undefined;
  const detailPrep =
    detailTarget?.kind === "PREP"
      ? prepTemplates.find((t) => t.id === detailTarget.id)
      : undefined;
  const detailSourceIng = detailPrep
    ? branchIngredients.find((i) => i.id === detailPrep.sourceIngredientId)
    : undefined;

  const detailPreviewExpiryIso = detailIng
    ? computePreviewExpiryIso(
        detailIng.openedShelfLifeHours ?? 48,
        detailIng.primaryExpiryDate,
      )
    : detailPrep
      ? computePreviewExpiryIso(
          detailPrep.prepShelfLifeHours,
          detailSourceIng?.primaryExpiryDate,
        )
      : "";

  return (
    <>
      <Stack gap="lg">
        <div className="flex items-center justify-center">
          <div
            className={
              "inline-flex items-center rounded-full border border-border " +
              "bg-card p-1 shadow-xs"
            }
          >
            <button
              type="button"
              onClick={() => handleSwitchMode("RAW")}
              className={
                "inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm " +
                "font-semibold transition-all cursor-pointer " +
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
                "font-semibold transition-all cursor-pointer " +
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
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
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
                  placeholder={
                    mode === "RAW"
                      ? "Nhập tên nguyên vật liệu rồi bấm Tìm kiếm..."
                      : "Nhập tên bán thành phẩm rồi bấm Tìm kiếm..."
                  }
                  className="h-11 pl-10 pr-9 rounded-full"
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
                <Button
                  size="lg"
                  variant="secondary"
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
              <p className="text-xs font-medium text-destructive mt-2">
                {batchError}
              </p>
            ) : null}
          </CardHeader>

          <CardContent className="min-h-[440px] flex flex-col justify-between">
            {!hasQuery ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={<Search />}
                  title={
                    mode === "RAW"
                      ? "Nhập tên nguyên vật liệu rồi bấm Tìm kiếm"
                      : "Nhập tên bán thành phẩm rồi bấm Tìm kiếm"
                  }
                  description={
                    "Các mặt hàng liên quan sẽ hiển thị tại đây để xem Date " +
                    "hoặc tick chọn in tem."
                  }
                />
              </div>
            ) : totalItems === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={<Clock />}
                  title="Không tìm thấy sản phẩm phù hợp"
                  description="Thử từ khóa khác hoặc chuyển sang nhóm còn lại."
                />
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div
                  className={
                    "rounded-2xl border border-border divide-y " +
                    "divide-border overflow-hidden"
                  }
                >
                  {mode === "RAW"
                    ? pagedRaw.map((ing) => (
                        <KitchenShelfLifeRow
                          key={ing.id}
                          name={ing.name}
                          isChecked={selectedIds.has(ing.id)}
                          onInspect={() =>
                            setDetailTarget({ kind: "RAW", id: ing.id })
                          }
                          onToggle={() => toggleSelect(ing.id)}
                        />
                      ))
                    : pagedPrep.map((tpl) => (
                        <KitchenShelfLifeRow
                          key={tpl.id}
                          name={tpl.name}
                          isChecked={selectedIds.has(tpl.id)}
                          onInspect={() =>
                            setDetailTarget({ kind: "PREP", id: tpl.id })
                          }
                          onToggle={() => toggleSelect(tpl.id)}
                        />
                      ))}
                </div>

                <PaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </Stack>
      <KitchenShelfLifeModals
        detailTarget={detailTarget}
        onCloseDetail={() => setDetailTarget(null)}
        detailIng={detailIng}
        detailPrep={detailPrep}
        detailSourceIng={detailSourceIng}
        detailPreviewExpiryIso={detailPreviewExpiryIso}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        previewDrafts={previewDrafts}
        onClosePreview={() => setPreviewDrafts([])}
        printCounts={printCounts}
        onUpdatePrintCount={updatePrintCount}
        activeConfig={activeConfig}
        onConfirmPrint={handleConfirmPrint}
      />
    </>
  );
}