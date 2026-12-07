import { KitchenTimePickerPopover } from "./KitchenTimePickerPopover";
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
  /** Stable row key used for selection bookkeeping. */
  readonly id: string;
  /** Whether this label belongs to a raw ingredient or a prep batch. */
  readonly kind: "RAW" | "PREP";
  /** Ingredient or prep template display name. */
  readonly itemName: string;
  /** Unit shown on the sticker. */
  readonly unit: string;
  /** Standard shelf-life hours after opening/prep. */
  readonly shelfLifeHours: number;
  /** Primary expiry date (YYYY-MM-DD) for raw ingredients. */
  readonly primaryExpiryDate?: string;
  /** Storage temperature/condition (e.g. 0–5°C, -18°C). */
  readonly storageCondition: string;
  /** ISO timestamp when the batch was started. */
  readonly startedAt: string;
  /** ISO timestamp of the computed effective expiry. */
  readonly effectiveExpiryAt: string;
}

/** Default thermal sticker layout configuration. */
export const DEFAULT_LABEL_CONFIG: LabelTemplateConfig = {
  headerTitle: "LẨU À LA CARTE • KIỂM SOÁT DATE",
  showTypeBadge: true,
  showStartedAt: true,
  showCreatedBy: true,
  storageNote: "0–5°C",
};

/** Computes bounded preview expiry ISO timestamp from an optional start time. */
export function computePreviewExpiryIso(
  hours: number,
  primaryExpiryDate?: string,
  startedAtIso?: string,
): string {
  const baseMs = startedAtIso ? new Date(startedAtIso).getTime() : Date.now();
  const safeBaseMs = Number.isNaN(baseMs) ? Date.now() : baseMs;
  const targetMs = safeBaseMs + hours * 3600000;
  if (!primaryExpiryDate) {
    return new Date(targetMs).toISOString();
  }
  const primaryEndMs = new Date(`${primaryExpiryDate}T23:59:59`).getTime();
  if (Number.isNaN(primaryEndMs)) {
    return new Date(targetMs).toISOString();
  }
  return new Date(Math.min(targetMs, primaryEndMs)).toISOString();
}

/** Extracts local HH:mm string from an ISO timestamp for <input type="time">. */
function toLocalTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return "00:00";
  }
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Props for detail inspection & thermal sticker preview dialogs. */
export interface KitchenShelfLifeModalsProps {
  /** Batch currently opened in the detail dialog, or null. */
  readonly detailTarget: {
    /** Whether the batch is a raw ingredient or prep batch. */
    readonly kind: "RAW" | "PREP";
    /** Batch identifier. */
    readonly id: string;
  } | null;
  /** Closes the detail dialog. */
  readonly onCloseDetail: () => void;
  /** Raw ingredient backing the opened batch. */
  readonly detailIng: Ingredient | undefined;
  /** Prep template backing the opened batch. */
  readonly detailPrep: PrepTemplate | undefined;
  /** Batches ticked for label printing. */
  readonly selectedIds: ReadonlySet<string>;
  /** Toggles one batch in the print selection. */
  readonly onToggleSelect: (id: string) => void;
  /** Labels queued for the batch print preview. */
  readonly previewDrafts: readonly PreviewLabelDraft[];
  /** Closes the print preview dialog. */
  readonly onClosePreview: () => void;
  /** Number of copies to print per batch id. */
  readonly printCounts: ReadonlyMap<string, number>;
  /** Updates the copy count for one batch. */
  readonly onUpdatePrintCount: (id: string, val: number) => void;
  /**
   * Updates the opened/prepped time (HH:mm) for one batch and recomputes
   * expiry.
   */
  readonly onUpdateStartedTime: (id: string, hhmm: string) => void;
  /** Active thermal sticker template configuration. */
  readonly activeConfig: LabelTemplateConfig;
  /** Confirms the queued label print run. */
  readonly onConfirmPrint: () => void;
  /** Creates a RAW_OPENED label for the currently inspected ingredient. */
  readonly onCreateLabel?: (ingredientId: string) => Promise<void>;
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
  selectedIds,
  onToggleSelect,
  previewDrafts,
  onClosePreview,
  printCounts,
  onUpdatePrintCount,
  onUpdateStartedTime,
  activeConfig,
  onConfirmPrint,
  onCreateLabel,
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
            <>
              {detailTarget.kind === "RAW" && detailIng && onCreateLabel ? (
                <Button
                  variant="default"
                  onClick={() => {
                    onCreateLabel(detailIng.id);
                    onCloseDetail();
                  }}
                  className="mr-2"
                >
                  <Printer />
                  Tạo tem khui gói
                </Button>
              ) : null}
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
            </>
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
                  <MutedText>Nhiệt độ bảo quản</MutedText>
                  <strong>
                    {detailIng.storageCondition ||
                      activeConfig.storageNote ||
                      "0–5°C"}
                  </strong>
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
                  <MutedText>Chuẩn dùng sau sơ chế</MutedText>
                  <strong>{detailPrep.prepShelfLifeHours} giờ</strong>
                </InlineRow>
              </SurfaceBox>
              <SurfaceBox>
                <InlineRow justify="between">
                  <MutedText>Nhiệt độ bảo quản</MutedText>
                  <strong>
                    {detailPrep.storageCondition ||
                      activeConfig.storageNote ||
                      "0–5°C"}
                  </strong>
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
        description=""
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

                <div className="border-border/80 flex flex-col gap-1.5 border-t pt-2.5">
                  {activeConfig.showStartedAt ? (
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">
                        {lbl.kind === "RAW" ? "Ngày mở:" : "Ngày sơ chế:"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <KitchenTimePickerPopover
                          value={toLocalTimeInput(lbl.startedAt)}
                          ariaLabel={`Chọn giờ ${lbl.itemName}`}
                          onConfirm={(hhmm) =>
                            onUpdateStartedTime(lbl.id, hhmm)
                          }
                        />
                        <span className="text-muted-foreground text-[11px] tabular-nums">
                          {new Date(lbl.startedAt).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                  ) : null}
                  {lbl.kind === "RAW" ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        HSD gốc (NCC):
                      </span>
                      <span className="font-medium tabular-nums">
                        {lbl.primaryExpiryDate
                          ? formatDateVn(lbl.primaryExpiryDate)
                          : "Chưa cập nhật"}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground font-bold">HSD:</span>
                    <strong className="text-destructive font-extrabold tabular-nums">
                      {formatDateTimeVn(lbl.effectiveExpiryAt)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between pt-0.5 text-xs">
                    <span className="text-muted-foreground">Bảo quản:</span>
                    <Badge variant="secondary" className="text-[11px]">
                      {lbl.storageCondition}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CenteredFormDialog>
    </>
  );
}
