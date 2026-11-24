import {
  Check,
  ChevronLeft,
  ChevronRight,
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
import { useRestaurant } from "@/src/context/RestaurantContext";
import {
  formatDateTimeVn,
  formatDateVn,
} from "@/src/components/inventory/inventoryHelpers";
import {
  CenteredFormDialog,
  EmptyState,
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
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

/** Props for Kitchen Shelf-Life control view with 2 modes & batch print. */
export interface KitchenShelfLifeSectionProps {
  /** Active branch raw ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Standardized semi-finished prep templates governed by Admin. */
  readonly prepTemplates: readonly PrepTemplate[];
  /** Active branch shelf-life labels. */
  readonly branchLabels: readonly ShelfLifeLabel[];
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
 * - 2 clean modes: Nguyên vật liệu (NVL) & Bán thành phẩm (BTP)
 * - Full-width search bar + clean compact list + right-side checkboxes
 * - Click any product row to inspect its standardized shelf-life dates
 * - Batch print rectangular thermal labels styled for kitchen containers
 */
export function KitchenShelfLifeSection({
  branchIngredients,
  prepTemplates,
  onOpenPackage,
  onCreatePrepBatch,
}: KitchenShelfLifeSectionProps): React.JSX.Element {
  const { currentUser } = useRestaurant();
  const [mode, setMode] = useState<"RAW" | "PREP">("RAW");
  const [query, setQuery] = useState<string>("");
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

  const cleanQuery = query.trim().toLowerCase();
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
    const safeCount = Math.max(1, Math.min(20, Math.round(count)));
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleSwitchMode("RAW")}
            className={
              "flex items-center gap-3.5 rounded-2xl border-2 px-5 py-4 " +
              "text-left transition-all cursor-pointer " +
              (mode === "RAW"
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/40")
            }
          >
            <div
              className={
                "flex size-11 items-center justify-center rounded-xl shrink-0 " +
                (mode === "RAW"
                  ? "bg-primary-foreground/15"
                  : "bg-muted text-foreground")
              }
            >
              <PackageOpen className="size-5" />
            </div>
            <strong className="text-base sm:text-lg font-extrabold tracking-tight">
              Nguyên vật liệu (NVL)
            </strong>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode("PREP")}
            className={
              "flex items-center gap-3.5 rounded-2xl border-2 px-5 py-4 " +
              "text-left transition-all cursor-pointer " +
              (mode === "PREP"
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/40")
            }
          >
            <div
              className={
                "flex size-11 items-center justify-center rounded-xl shrink-0 " +
                (mode === "PREP"
                  ? "bg-primary-foreground/15"
                  : "bg-muted text-foreground")
              }
            >
              <Layers className="size-5" />
            </div>
            <strong className="text-base sm:text-lg font-extrabold tracking-tight">
              Bán thành phẩm (BTP)
            </strong>
          </button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full">
              <div className="relative flex-1 flex items-center">
                <Search
                  className={
                    "size-4 text-muted-foreground absolute left-3.5 " +
                    "pointer-events-none"
                  }
                />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={
                    mode === "RAW"
                      ? "Nhập tên nguyên vật liệu cần tìm..."
                      : "Nhập tên bán thành phẩm cần tìm..."
                  }
                  className="h-10 rounded-full pl-9 pr-9 w-full"
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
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
                  onClick={() => setPage(1)}
                >
                  <Search />
                  Tìm kiếm
                </Button>
                {selectedIds.size > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => setSelectedIds(new Set<string>())}
                  >
                    Bỏ chọn
                  </Button>
                ) : null}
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

          <CardContent className="min-h-[460px] flex flex-col justify-between">
            {!hasQuery ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={<Search />}
                  title={
                    mode === "RAW"
                      ? "Nhập tên nguyên vật liệu để tìm kiếm"
                      : "Nhập tên bán thành phẩm để tìm kiếm"
                  }
                  description={
                    "Kết quả khớp từ khóa sẽ hiển thị tại đây để xem Date " +
                    "hoặc tick chọn in tem."
                  }
                />
              </div>
            ) : totalItems === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState
                  icon={<Clock />}
                  title="Không tìm thấy sản phẩm phù hợp"
                  description="Thử nhập từ khóa khác hoặc chuyển sang nhóm còn lại."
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
                                  ? "border-primary bg-primary text-primary-foreground"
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
                                  ? "border-primary bg-primary text-primary-foreground"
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

                {totalPages > 1 ? (
                  <div className="flex items-center justify-between pt-1">
                    <MutedText>
                      Trang {safePage} / {totalPages} ({totalItems} mục)
                    </MutedText>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={safePage <= 1}
                        onClick={() => setPage(safePage - 1)}
                        aria-label="Trang trước"
                      >
                        <ChevronLeft />
                      </Button>
                      {Array.from(
                        { length: totalPages },
                        (_, idx) => idx + 1,
                      ).map((num) => (
                        <Button
                          key={num}
                          size="sm"
                          variant={num === safePage ? "default" : "outline"}
                          onClick={() => setPage(num)}
                        >
                          {num}
                        </Button>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage(safePage + 1)}
                        aria-label="Trang sau"
                      >
                        <ChevronRight />
                      </Button>
                    </div>
                  </div>
                ) : null}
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
        title={`Tem Date in (${previewDrafts.length} mục)`}
        description="Khổ tem chữ nhật tiêu chuẩn dán hộp / khay bảo quản."
        footer={
          <Button onClick={handleConfirmPrint}>
            <Printer />
            In & Lưu tem
          </Button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {previewDrafts.map((lbl) => (
            <div
              key={lbl.id}
              className={
                "rounded-xl border-2 border-dashed border-foreground/30 " +
                "bg-card p-4 flex flex-col justify-between gap-3 min-h-40"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">
                  {lbl.kind === "RAW" ? "NVL KHUI" : "BTP SƠ CHẾ"}
                </Badge>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">
                    Số tem:
                  </span>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    step="1"
                    value={String(printCounts.get(lbl.id) ?? 1)}
                    onChange={(e) =>
                      updatePrintCount(lbl.id, Number(e.target.value))
                    }
                    className="h-7 w-14 text-center text-xs font-bold px-1"
                    aria-label={`Số tem ${lbl.itemName}`}
                  />
                </div>
              </div>
              <strong className="text-base font-extrabold leading-snug text-foreground">
                {lbl.itemName}
              </strong>

              <div className="border-t border-border/80 pt-2.5 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Mở / Làm:</span>
                  <span className="font-medium tabular-nums">
                    {formatDateTimeVn(lbl.startedAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-foreground">HSD:</span>
                  <strong className="font-extrabold text-destructive tabular-nums">
                    {formatDateTimeVn(lbl.effectiveExpiryAt)}
                  </strong>
                </div>
                <span className="text-[11px] text-muted-foreground pt-0.5">
                  Người in: {currentUser?.fullName ?? "Bếp trưởng"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CenteredFormDialog>
    </>
  );
}
