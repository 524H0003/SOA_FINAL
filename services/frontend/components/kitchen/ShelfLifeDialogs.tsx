import { Check, ChevronDown, ChevronUp, Printer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatDateTimeVn,
  formatDateVn,
} from "@/components/inventory/inventoryHelpers";
import {
  CenteredFormDialog,
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

/** Thermal sticker draft shown in print preview before persisting to stock log. */
export interface PreviewLabelDraft {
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

/** Props for ShelfLifeDetailDialog. */
export interface ShelfLifeDetailDialogProps {
  /** Active detail target or null. */
  readonly detailTarget: {
    readonly kind: "RAW" | "PREP";
    readonly id: string;
  } | null;
  /** Matched raw ingredient when kind is RAW. */
  readonly detailIng?: Ingredient;
  /** Matched prep template when kind is PREP. */
  readonly detailPrep?: PrepTemplate;
  /** Source raw ingredient for prep template. */
  readonly detailSourceIng?: Ingredient;
  /** Preview effective expiry ISO string. */
  readonly detailPreviewExpiryIso: string;
  /** Set of currently selected item ids. */
  readonly selectedIds: ReadonlySet<string>;
  /** Closes detail modal. */
  readonly onClose: () => void;
  /** Toggles selection state for an item id. */
  readonly onToggleSelect: (id: string) => void;
}

/** Modal displaying primary and secondary shelf-life rules for an item. */
export function ShelfLifeDetailDialog({
  detailTarget,
  detailIng,
  detailPrep,
  detailSourceIng,
  detailPreviewExpiryIso,
  selectedIds,
  onClose,
  onToggleSelect,
}: ShelfLifeDetailDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={detailTarget !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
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
            variant={selectedIds.has(detailTarget.id) ? "secondary" : "default"}
            onClick={() => {
              onToggleSelect(detailTarget.id);
              onClose();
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
  );
}

/** Props for ShelfLifePrintPreviewDialog. */
export interface ShelfLifePrintPreviewDialogProps {
  /** Label drafts queued for printing. */
  readonly previewDrafts: readonly PreviewLabelDraft[];
  /** Active thermal sticker layout config. */
  readonly activeConfig: LabelTemplateConfig;
  /** Copy counts keyed by item id. */
  readonly printCounts: ReadonlyMap<string, number>;
  /** Staff name shown on sticker footer. */
  readonly staffName: string;
  /** Dismisses print preview dialog. */
  readonly onClose: () => void;
  /** Updates copy count for an item id. */
  readonly onUpdatePrintCount: (id: string, count: number) => void;
  /** Confirms print trigger. */
  readonly onConfirmPrint: () => void;
}

/** Thermal sticker batch preview dialog with per-item copy steppers. */
export function ShelfLifePrintPreviewDialog({
  previewDrafts,
  activeConfig,
  printCounts,
  staffName,
  onClose,
  onUpdatePrintCount,
  onConfirmPrint,
}: ShelfLifePrintPreviewDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={previewDrafts.length > 0}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      size="lg"
      title="Xem trước tem Date"
      description="Khổ tem chữ nhật tiêu chuẩn dán hộp / khay bảo quản."
      footer={
        <Button onClick={onConfirmPrint}>
          <Printer />
          In tem
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {previewDrafts.map((lbl) => {
          const qty = printCounts.get(lbl.id) ?? 1;
          return (
            <div
              key={lbl.id}
              className={
                "border-foreground/30 rounded-xl border-2 border-dashed " +
                "bg-card flex min-h-44 flex-col justify-between gap-3 p-4"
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
                  <span className="text-muted-foreground text-[11px]">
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
                        onUpdatePrintCount(lbl.id, Number(e.target.value))
                      }
                      className={
                        "h-7 w-9 border-0 bg-transparent text-center text-xs " +
                        "px-1 font-bold shadow-none focus-visible:ring-0 " +
                        "[appearance:textfield] " +
                        "[&::-webkit-outer-spin-button]:appearance-none " +
                        "[&::-webkit-inner-spin-button]:appearance-none"
                      }
                      aria-label={`Số lượng ${lbl.itemName}`}
                    />
                    <div className="border-border flex flex-col border-l">
                      <button
                        type="button"
                        aria-label={`Tăng số lượng ${lbl.itemName}`}
                        onClick={() => onUpdatePrintCount(lbl.id, qty + 1)}
                        className={
                          "hover:bg-muted text-foreground px-1 py-0.5 " +
                          "cursor-pointer leading-none"
                        }
                      >
                        <ChevronUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Giảm số lượng ${lbl.itemName}`}
                        onClick={() => onUpdatePrintCount(lbl.id, qty - 1)}
                        className={
                          "border-border hover:bg-muted border-t px-1 py-0.5 " +
                          "text-foreground cursor-pointer leading-none"
                        }
                      >
                        <ChevronDown className="size-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <strong className="text-foreground text-base leading-snug font-extrabold">
                {lbl.itemName}
              </strong>

              <div className="border-border/80 flex flex-col gap-1 border-t pt-2.5">
                {activeConfig.showStartedAt ? (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Mở / Làm:</span>
                    <span className="font-medium tabular-nums">
                      {formatDateTimeVn(lbl.startedAt)}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground font-bold">HSD:</span>
                  <strong className="text-destructive font-extrabold tabular-nums">
                    {formatDateTimeVn(lbl.effectiveExpiryAt)}
                  </strong>
                </div>
                {activeConfig.showCreatedBy ? (
                  <span className="text-muted-foreground pt-0.5 text-[11px]">
                    Người in: {staffName}
                  </span>
                ) : null}
                {activeConfig.storageNote.length > 0 ? (
                  <span className="text-muted-foreground text-[11px]">
                    {activeConfig.storageNote}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </CenteredFormDialog>
  );
}
