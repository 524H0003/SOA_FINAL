import { ChevronDown, ChevronUp, Check, Printer } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatDateTimeVn,
  formatDateVn,
} from "@/src/components/inventory/inventoryHelpers";
import {
  CenteredFormDialog,
  InlineRow,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  Ingredient,
  LabelTemplateConfig,
  PrepTemplate,
} from "@/src/types/restaurant";

/** Draft preview item before confirming thermal label print. */
export interface PreviewLabelDraft {
  /** Unique identifier for the label entry. */
  readonly id: string;
  /** Shelf-life item kind, raw or prepared. */
  readonly kind: "RAW" | "PREP";
  /** Display name of the shelf-life item. */
  readonly itemName: string;
  /** Unit of measure for the shelf-life item. */
  readonly unit: string;
  /** Start timestamp used for the shelf-life label. */
  readonly startedAt: string;
  /** Effective expiry timestamp for the label. */
  readonly effectiveExpiryAt: string;
}

/** Default thermal sticker layout configuration. */
export const DEFAULT_LABEL_CONFIG: LabelTemplateConfig = {
  headerTitle: "LẨU À LA CARTE • KIỂM SOÁT DATE",
  showTypeBadge: true,
  showStartedAt: true,
  showCreatedBy: true,
  storageNote: "Bảo quản mát 0–4°C • FIFO dùng trước",
};

/** Computes bounded preview expiry ISO timestamp. */
export function computePreviewExpiryIso(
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

/** Props for detail inspection & thermal sticker preview dialogs. */
export interface KitchenShelfLifeModalsProps {
  /** Shelf-life item selected for detail inspection. */
  readonly detailTarget: {
    /** Shelf-life item kind, raw or prepared. */
    kind: "RAW" | "PREP";
    /** Unique identifier for the label entry. */
    id: string;
  } | null;
  /** Closes the shelf-life detail modal. */
  readonly onCloseDetail: () => void;
  /** Ingredient shown in the shelf-life detail modal. */
  readonly detailIng: Ingredient | undefined;
  /** Prepared template shown in the shelf-life detail modal. */
  readonly detailPrep: PrepTemplate | undefined;
  /** Source ingredient for the prepared template detail. */
  readonly detailSourceIng: Ingredient | undefined;
  /** Previewed expiry timestamp in ISO format. */
  readonly detailPreviewExpiryIso: string;
  /** Identifiers of selected shelf-life items. */
  readonly selectedIds: ReadonlySet<string>;
  /** Toggles selection of a shelf-life item. */
  readonly onToggleSelect: (id: string) => void;
  /** Draft label previews for selected items. */
  readonly previewDrafts: readonly PreviewLabelDraft[];
  /** Closes the label preview modal. */
  readonly onClosePreview: () => void;
  /** Print counts keyed by shelf-life item identifier. */
  readonly printCounts: ReadonlyMap<string, number>;
  /** Updates the print count for a label. */
  readonly onUpdatePrintCount: (id: string, val: number) => void;
  /** Active label template configuration. */
  readonly activeConfig: LabelTemplateConfig;
  /** Confirms printing of the selected labels. */
  readonly onConfirmPrint: () => void;
}

/** Single selectable row in the Kitchen Shelf-Life checklist. */
export function KitchenShelfLifeRow({
  name,
  isChecked,
  onInspect,
  onToggle,
}: {
  /** Display name of ingredient or prep template. */
  readonly name: string;
  /** Whether item is currently selected for printing. */
  readonly isChecked: boolean;
  /** Opens detail modal for this item. */
  readonly onInspect: () => void;
  /** Toggles print selection checkbox. */
  readonly onToggle: () => void;
}): React.JSX.Element {
  return (
    <div
      className={
        "flex items-center justify-between gap-3 px-4 py-3.5 transition-colors " +
        (isChecked ? "bg-primary/5" : "bg-card hover:bg-muted/40")
      }
    >
      <button
        type="button"
        onClick={onInspect}
        className="flex min-w-0 flex-1 cursor-pointer items-center text-left"
      >
        <strong className="text-foreground text-sm font-bold sm:text-base">
          {name}
        </strong>
      </button>

      <button
        type="button"
        role="checkbox"
        aria-checked={isChecked}
        aria-label={`Chọn ${name}`}
        onClick={onToggle}
        className={
          "flex size-6 shrink-0 items-center justify-center rounded-md border-2 " +
          "cursor-pointer transition-colors " +
          (isChecked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 bg-background")
        }
      >
        {isChecked ? <Check className="size-4 stroke-[3]" /> : null}
      </button>
    </div>
  );
}

/**
 * Renders the ingredient/BTP detail modal and the multi-sticker print preview
 * modal.
 */
export function KitchenShelfLifeModals({
  detailTarget,
  onCloseDetail,
  detailIng,
  detailPrep,
  detailSourceIng,
  detailPreviewExpiryIso,
  selectedIds,
  onToggleSelect,
  previewDrafts,
  onClosePreview,
  printCounts,
  onUpdatePrintCount,
  activeConfig,
  onConfirmPrint,
}: KitchenShelfLifeModalsProps): React.JSX.Element {
  return (
    <>
      <CenteredFormDialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) onCloseDetail();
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
                onToggleSelect(detailTarget.id);
                onCloseDetail();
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
          if (!open) onClosePreview();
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
    </>
  );
}
