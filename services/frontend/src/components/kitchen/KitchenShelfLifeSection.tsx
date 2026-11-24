import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  PackageOpen,
  Printer,
  Search,
  X,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  formatDateTimeVn,
  formatDateVn,
} from "@/src/components/inventory/inventoryHelpers";
import {
  CenteredFormDialog,
  EmptyState,
  InlineRow,
  MutedText,
  PaginationBar,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
  ShelfLifeLabel,
} from "@/src/types/restaurant";

/** Result returned when stamping an opened raw package or prep batch. */
export type StampLabelResult =
  | {
      /** Indicates label creation succeeded. */
      readonly ok: true;
      /** Created shelf-life label record. */
      readonly label: ShelfLifeLabel;
    }
  | {
      /** Indicates label creation failed validation. */
      readonly ok: false;
      /** Human-readable error message. */
      readonly message: string;
    };

/** Props for Kitchen Shelf-Life thermal printing workstation. */
export interface KitchenShelfLifeSectionProps {
  /** Active branch raw ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized semi-finished prep templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Active branch shelf-life labels. */
  readonly branchLabels: readonly ShelfLifeLabel[];
  /** Thermal label layout & content settings governed by Admin/HTTT. */
  readonly labelTemplateConfig?: LabelTemplateConfig;
  /** Records opening a raw package and returns the stamped label. */
  readonly onOpenPackage: (
    ingredientId: string,
    qtyLabel: string,
    deductQty: number,
  ) => StampLabelResult;
  /** Records preparing a semi-finished prep batch and returns its label. */
  readonly onCreatePrepBatch: (
    templateId: string,
    qtyLabel: string,
    deductQty: number,
  ) => StampLabelResult;
}

/** Thermal sticker draft shown in print preview before persisting to stock log. */
interface PreviewLabelDraft {
  /** Source ingredient or prep template identifier. */
  readonly id: string;
  /** Label type to stamp. */
  readonly kind: "RAW" | "PREP";
  /** Display name printed on thermal sticker. */
  readonly itemName: string;
  /** Unit printed and deducted when disposed. */
  readonly unit: string;
  /** Estimated opening / prep timestamp. */
  readonly startedAt: string;
  /** Estimated bounded expiry timestamp. */
  readonly effectiveExpiryAt: string;
}

const DEFAULT_LABEL_CONFIG: LabelTemplateConfig = {
  headerTitle: "LẨU À LA CARTE",
  showTypeBadge: true,
  showStartedAt: true,
  showCreatedBy: true,
  storageNote: "Bảo quản lạnh 0–4°C · Dùng theo FIFO",
};

const ITEMS_PER_PAGE = 7;

/** Computes preview effective expiry timestamp bounded by primary expiry. */
function computePreviewExpiryIso(
  hours: number,
  primaryExpiryDate?: string,
): string {
  const targetMs = Date.now() + hours * 3600000;
  if (!primaryExpiryDate) {
    return new Date(targetMs).toISOString();
  }
  const primaryEndMs = new Date(`${primaryExpiryDate}T23:59:59`).getTime();
  if (Number.isNaN(primaryEndMs)) {
    return new Date(targetMs).toISOString();
  }
  return new Date(Math.min(targetMs, primaryEndMs)).toISOString();
}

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
  onOpenPackage,
  onCreatePrepBatch,
}: KitchenShelfLifeSectionProps): React.JSX.Element {
  const { currentUser } = useRestaurant();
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

  /** Commits stamped labels matching print counts and triggers thermal print. */
  function handleConfirmPrint(): void {
    for (const draft of previewDrafts) {
      const count = printCounts.get(draft.id) ?? 1;
      const qtyLabel = `${count} ${draft.unit}`;
      const res =
        draft.kind === "RAW"
          ? onOpenPackage(draft.id, qtyLabel, count)
          : onCreatePrepBatch(draft.id, qtyLabel, count);
      if (!res.ok) {
        setBatchError(res.message);
        setPreviewDrafts([]);
        return;
      }
    }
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
              <PackageOpen className="size-4" />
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
              <Layers className="size-4" />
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
                  In tem ({selectedIds.size})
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
                    ? pagedRaw.map((ing) => {
                        const isChecked = selectedIds.has(ing.id);
                        return (
                          <div
                            key={ing.id}
                            className={
                              "flex items-center justify-between gap-3 px-4 " +
                              "py-3.5 transition-colors " +
                              (isChecked
                                ? "bg-primary/5"
                                : "bg-card hover:bg-muted/40")
                            }
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setDetailTarget({ kind: "RAW", id: ing.id })
                              }
                              className={
                                "flex items-center text-left min-w-0 " +
                                "flex-1 cursor-pointer"
                              }
                            >
                              <strong
                                className={
                                  "text-sm sm:text-base font-bold " +
                                  "text-foreground"
                                }
                              >
                                {ing.name}
                              </strong>
                            </button>

                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isChecked}
                              aria-label={`Chọn ${ing.name}`}
                              onClick={() => toggleSelect(ing.id)}
                              className={
                                "flex size-6 shrink-0 items-center " +
                                "justify-center rounded-md border-2 " +
                                "transition-colors cursor-pointer " +
                                (isChecked
                                  ? "border-primary bg-primary " +
                                    "text-primary-foreground"
                                  : "border-muted-foreground/40 bg-background")
                              }
                            >
                              {isChecked ? (
                                <Check className="size-4 stroke-[3]" />
                              ) : null}
                            </button>
                          </div>
                        );
                      })
                    : pagedPrep.map((tpl) => {
                        const isChecked = selectedIds.has(tpl.id);
                        return (
                          <div
                            key={tpl.id}
                            className={
                              "flex items-center justify-between gap-3 px-4 " +
                              "py-3.5 transition-colors " +
                              (isChecked
                                ? "bg-primary/5"
                                : "bg-card hover:bg-muted/40")
                            }
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setDetailTarget({ kind: "PREP", id: tpl.id })
                              }
                              className={
                                "flex items-center text-left min-w-0 " +
                                "flex-1 cursor-pointer"
                              }
                            >
                              <strong
                                className={
                                  "text-sm sm:text-base font-bold " +
                                  "text-foreground"
                                }
                              >
                                {tpl.name}
                              </strong>
                            </button>

                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isChecked}
                              aria-label={`Chọn ${tpl.name}`}
                              onClick={() => toggleSelect(tpl.id)}
                              className={
                                "flex size-6 shrink-0 items-center " +
                                "justify-center rounded-md border-2 " +
                                "transition-colors cursor-pointer " +
                                (isChecked
                                  ? "border-primary bg-primary " +
                                    "text-primary-foreground"
                                  : "border-muted-foreground/40 bg-background")
                              }
                            >
                              {isChecked ? (
                                <Check className="size-4 stroke-[3]" />
                              ) : null}
                            </button>
                          </div>
                        );
                      })}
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

      <CenteredFormDialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetailTarget(null);
          }
        }}
        title={detailIng?.name ?? detailPrep?.name ?? "Thông tin Date"}
        description={
          detailIng
            ? "Thông số hạn sử dụng chuẩn của nguyên vật liệu."
            : "Thông số hạn sử dụng chuẩn của bán thành phẩm."
        }
        footer={
          detailTarget ? (
            <Button
              variant={
                selectedIds.has(detailTarget.id) ? "secondary" : "default"
              }
              onClick={() => {
                toggleSelect(detailTarget.id);
                setDetailTarget(null);
              }}
            >
              <Check />
              {selectedIds.has(detailTarget.id)
                ? "Bỏ khỏi danh sách in"
                : "Thêm vào in tem"}
            </Button>
          ) : null
        }
      >
        <Stack gap="sm">
          {detailIng ? (
            <>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Phân loại</MutedText>
                  <Badge variant="outline">Nguyên vật liệu</Badge>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>HSD gốc (Nhà cung cấp)</MutedText>
                  <strong>
                    {detailIng.primaryExpiryDate
                      ? formatDateVn(detailIng.primaryExpiryDate)
                      : "Chưa cập nhật"}
                  </strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Chuẩn dùng sau khi khui bao bì</MutedText>
                  <strong>{detailIng.openedShelfLifeHours ?? 48} giờ</strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Hạn sử dụng nếu khui ngay lúc này</MutedText>
                  <strong>{formatDateTimeVn(detailPreviewExpiryIso)}</strong>
                </InlineRow>
              </SurfaceBox>
            </>
          ) : detailPrep ? (
            <>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Phân loại</MutedText>
                  <Badge variant="outline">Bán thành phẩm</Badge>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Nguyên liệu gốc cấu thành</MutedText>
                  <strong>{detailPrep.sourceIngredientName}</strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>HSD gốc của NVL cấu thành</MutedText>
                  <strong>
                    {detailSourceIng?.primaryExpiryDate
                      ? formatDateVn(detailSourceIng.primaryExpiryDate)
                      : "Chưa cập nhật"}
                  </strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Chuẩn dùng sau sơ chế</MutedText>
                  <strong>{detailPrep.prepShelfLifeHours} giờ</strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Hạn sử dụng nếu làm ngay lúc này</MutedText>
                  <strong>{formatDateTimeVn(detailPreviewExpiryIso)}</strong>
                </InlineRow>
              </SurfaceBox>
            </>
          ) : null}
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={previewDrafts.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewDrafts([]);
          }
        }}
        size="lg"
        title="Xem trước tem Date"
        description="Khổ tem chữ nhật tiêu chuẩn dán hộp / khay bảo quản."
        footer={
          <Button onClick={handleConfirmPrint}>
            <Printer />
            In tem
          </Button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {previewDrafts.map((lbl) => {
            const qty = printCounts.get(lbl.id) ?? 1;
            return (
              <div
                key={lbl.id}
                className={
                  "rounded-xl border-2 border-dashed border-foreground/30 " +
                  "bg-card p-4 flex flex-col justify-between gap-3 min-h-44"
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span
                      className={
                        "text-[10px] font-bold tracking-wider " +
                        "text-muted-foreground uppercase"
                      }
                    >
                      {activeConfig.headerTitle}
                    </span>
                    {activeConfig.showTypeBadge ? (
                      <Badge variant="outline" className="w-fit">
                        {lbl.kind === "RAW" ? "NVL KHUI" : "BTP SƠ CHẾ"}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">
                      Số lượng:
                    </span>
                    <div
                      className={
                        "inline-flex items-center rounded-lg border " +
                        "border-border bg-background overflow-hidden"
                      }
                    >
                      <Input
                        type="number"
                        min="1"
                        max="20"
                        step="1"
                        value={String(qty)}
                        onChange={(e) =>
                          updatePrintCount(lbl.id, Number(e.target.value))
                        }
                        className={
                          "h-7 w-9 border-0 bg-transparent text-center text-xs " +
                          "font-bold px-1 shadow-none focus-visible:ring-0 " +
                          "[appearance:textfield] " +
                          "[&::-webkit-outer-spin-button]:appearance-none " +
                          "[&::-webkit-inner-spin-button]:appearance-none"
                        }
                        aria-label={`Số lượng ${lbl.itemName}`}
                      />
                      <div className="flex flex-col border-l border-border">
                        <button
                          type="button"
                          aria-label={`Tăng số lượng ${lbl.itemName}`}
                          onClick={() => updatePrintCount(lbl.id, qty + 1)}
                          className={
                            "px-1 py-0.5 hover:bg-muted text-foreground " +
                            "cursor-pointer leading-none"
                          }
                        >
                          <ChevronUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Giảm số lượng ${lbl.itemName}`}
                          onClick={() => updatePrintCount(lbl.id, qty - 1)}
                          className={
                            "px-1 py-0.5 border-t border-border hover:bg-muted " +
                            "text-foreground cursor-pointer leading-none"
                          }
                        >
                          <ChevronDown className="size-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <strong className="text-base font-extrabold leading-snug text-foreground">
                  {lbl.itemName}
                </strong>

                <div className="border-t border-border/80 pt-2.5 flex flex-col gap-1">
                  {activeConfig.showStartedAt ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Mở / Làm:</span>
                      <span className="font-medium tabular-nums">
                        {formatDateTimeVn(lbl.startedAt)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-foreground">HSD:</span>
                    <strong className="font-extrabold text-destructive tabular-nums">
                      {formatDateTimeVn(lbl.effectiveExpiryAt)}
                    </strong>
                  </div>
                  {activeConfig.showCreatedBy ? (
                    <span className="text-[11px] text-muted-foreground pt-0.5">
                      Người in: {currentUser?.fullName ?? "Bếp trưởng"}
                    </span>
                  ) : null}
                  {activeConfig.storageNote.length > 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      {activeConfig.storageNote}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </CenteredFormDialog>
    </>
  );
}
