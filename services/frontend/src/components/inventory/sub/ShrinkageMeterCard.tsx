/**
 * Monthly shrinkage meter combining Waste Disposal VND + Stocktake shortage VND
 * against the configured ceiling threshold, with 1/month audited reset.
 */

import { AlertTriangle, RotateCcw, ShieldAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  InlineRow,
  MetricValue,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import type { ApiMonthlyShrinkageSummary } from "@/src/services/api/inventory";
import { restaurantService } from "@/src/services/restaurantService";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateTimeVn } from "../inventoryHelpers";
import { InventoryStocktakeDialogs } from "./InventoryStocktakeDialogs";

/** Props for the combined monthly shrinkage meter bar widget. */
export interface ShrinkageMeterCardProps {
  /** Active branch UUID for fetching and resetting monthly shrinkage. */
  readonly branchId: string;
  /** Optional live un-posted stocktake shortage VND to preview on bar. */
  readonly extraLiveLossVnd?: number;
  /** External counter/key triggering a fresh fetch when mutations happen. */
  readonly refreshTrigger?: number;
  /** Optional callback invoked after a successful monthly reset. */
  readonly onResetComplete?: () => void;
}

/** Renders visual shrinkage ceiling bar, VND breakdown, and 1/month reset. */
export function ShrinkageMeterCard({
  branchId,
  extraLiveLossVnd = 0,
  refreshTrigger = 0,
  onResetComplete,
}: ShrinkageMeterCardProps): React.JSX.Element | null {
  const [summary, setSummary] = useState<ApiMonthlyShrinkageSummary | null>(
    null,
  );
  const [resetModalOpen, setResetModalOpen] = useState<boolean>(false);
  const [resetReason, setResetReason] = useState<string>("");
  const [auditsModalOpen, setAuditsModalOpen] = useState<boolean>(false);

  const loadSummary = useCallback(async () => {
    if (!branchId) {
      return;
    }
    const res = await restaurantService.getMonthlyShrinkageSummary(branchId);
    if (res.ok) {
      setSummary(res.data);
    }
  }, [branchId]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary, refreshTrigger]);

  if (!branchId) {
    return null;
  }

  const wasteVnd = Number(summary?.waste_loss_value ?? 0) || 0;
  const stocktakeVnd = Number(summary?.stocktake_loss_value ?? 0) || 0;
  const persistedTotal = Number(summary?.total_shrinkage_value ?? 0) || 0;
  const ceiling = Number(summary?.ceiling_threshold ?? 50_000_000) || 50_000_000;
  const combinedTotal = persistedTotal + Math.max(0, extraLiveLossVnd);
  const rawPct = ceiling > 0 ? (combinedTotal / ceiling) * 100 : 0;
  const clampedPct = Math.min(100, Number(rawPct.toFixed(1)));
  const isOver = combinedTotal >= ceiling;
  const canReset = summary ? summary.can_reset_this_month : true;
  const audits = summary?.audits ?? [];
  const barColor = isOver
    ? "bg-destructive"
    : clampedPct >= 70
      ? "bg-amber-500"
      : "bg-emerald-500";

  async function handleConfirmReset(): Promise<void> {
    if (resetReason.trim().length < 3) {
      toast.error("Vui lòng nhập lý do reset khấu hao (tối thiểu 3 ký tự).");
      return;
    }
    const res = await restaurantService.resetMonthlyShrinkage(
      branchId,
      resetReason.trim(),
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    setResetReason("");
    setResetModalOpen(false);
    await loadSummary();
    onResetComplete?.();
  }

  return (
    <>
      <SurfaceBox>
        <Stack gap="sm">
          <InlineRow justify="between">
            <Stack gap="xs">
              <InlineRow gap="sm">
                <strong>
                  Thanh khấu hao tháng {summary?.month_key ?? "hiện tại"} (Xuất
                  hủy + Kiểm kê thiếu)
                </strong>
                {isOver ? (
                  <Badge variant="destructive">
                    <AlertTriangle className="mr-1 size-3.5" />
                    Vượt mức trần ({formatVnd(ceiling)})
                  </Badge>
                ) : (
                  <Badge variant="outline">{clampedPct}% mức trần</Badge>
                )}
              </InlineRow>
              <MutedText>
                Xuất hủy: <strong>{formatVnd(wasteVnd)}</strong> + Kiểm kê
                thiếu: <strong>{formatVnd(stocktakeVnd)}</strong>
                {extraLiveLossVnd > 0
                  ? ` + Tạm tính đang nhập: ${formatVnd(extraLiveLossVnd)}`
                  : ""}{" "}
                = <strong>{formatVnd(combinedTotal)}</strong> / Trần{" "}
                {formatVnd(ceiling)}
              </MutedText>
            </Stack>

            <InlineRow gap="xs">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canReset}
                title={
                  canReset
                    ? "Reset thanh khấu hao về 0 (tối đa 1 lần mỗi tháng)"
                    : "Tháng này đã thực hiện reset khấu hao"
                }
                onClick={() => setResetModalOpen(true)}
              >
                <RotateCcw />
                {canReset ? "Reset khấu hao (1 lần/tháng)" : "Đã reset tháng này"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setAuditsModalOpen(true)}
              >
                <ShieldAlert />
                Lịch sử Reset ({audits.length})
              </Button>
            </InlineRow>
          </InlineRow>

          <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
            <div
              className={`h-full transition-all duration-300 ${barColor}`}
              style={{ width: `${clampedPct}%` }}
            />
          </div>

          <InlineRow justify="between">
            <MetricValue>{formatVnd(combinedTotal)}</MetricValue>
            <MutedText>
              {summary?.last_reset_at
                ? `Lần reset gần nhất: ${formatDateTimeVn(summary.last_reset_at)}` +
                  ` — ${summary.last_reset_reason ?? ""}`
                : `Mức trần quy định: ${formatVnd(ceiling)} · Reset tối đa 1 lần/tháng`}
            </MutedText>
          </InlineRow>
        </Stack>
      </SurfaceBox>

      <InventoryStocktakeDialogs
        resetModalOpen={resetModalOpen}
        setResetModalOpen={setResetModalOpen}
        resetReason={resetReason}
        setResetReason={setResetReason}
        onConfirmReset={() => void handleConfirmReset()}
        auditsModalOpen={auditsModalOpen}
        setAuditsModalOpen={setAuditsModalOpen}
        audits={audits}
      />
    </>
  );
}
