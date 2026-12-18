import {
  AlertTriangle,
  CheckSquare,
  Download,
  History,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TabsContent } from "@/components/ui/tabs";
import {
  InlineRow,
  MetricValue,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import type { ApiShrinkageResetAudit } from "@/src/services/api/inventory";
import { restaurantService } from "@/src/services/restaurantService";
import type {
  StocktakeRecord,
  Supplier,
  SupplierSkuMapping,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import {
  computeLiveShrinkageSummary,
  type StocktakeGroup,
} from "./inventoryHelpers";
import { InventoryStocktakeDialogs } from "./sub/InventoryStocktakeDialogs";
import { InventoryStocktakeTable } from "./sub/InventoryStocktakeTable";
import { ShrinkageMeterCard } from "./sub/ShrinkageMeterCard";

/** Props for end-of-day stocktake tab. */
export interface InventoryBomStocktakeSectionProps {
  /** Active branch id used for creating/pulling stocktakes. */
  readonly activeBranchId?: string;
  /** Stocktake history records for displaying VND shrinkage and audits. */
  readonly branchStocktakes?: readonly StocktakeRecord[];
  /** Contracted suppliers for rendering per-ingredient supplier info. */
  readonly suppliers?: readonly Supplier[];
  /** Many-to-one supplier SKU mappings linked to branch ingredients. */
  readonly supplierSkus?: readonly SupplierSkuMapping[];
  /** Reloads synchronized state after stocktake pull/reset actions. */
  readonly onRefresh?: () => void;
  /** Stocktake grouped ingredients. */
  readonly stocktakeGroups: readonly StocktakeGroup[];
  /** Collapsed stocktake groups set. */
  readonly collapsedGroups: ReadonlySet<string>;
  /** Toggles stocktake group collapsed state. */
  readonly onToggleGroup: (name: string) => void;
  /** Physical counted inputs keyed by ingredient id. */
  readonly countedInputs: ReadonlyMap<string, string>;
  /** Updates counted input value for one ingredient. */
  readonly onUpdateCountInput: (ingId: string, val: string) => void;
  /** Number of saved stocktake history records. */
  readonly branchStocktakeHistoryCount: number;
  /** Opens stocktake history modal. */
  readonly onOpenHistoryModal: () => void;
  /** Finalizes end-of-day stocktake. */
  readonly onFinalizeStocktake: () => void;
}

/** Renders End-of-Day Stocktake tab inside InventoryPage. */
export function InventoryBomStocktakeSection({
  activeBranchId = "",
  branchStocktakes = [],
  suppliers = [],
  supplierSkus = [],
  onRefresh,
  stocktakeGroups,
  collapsedGroups,
  onToggleGroup,
  countedInputs,
  onUpdateCountInput,
  onOpenHistoryModal,
  onFinalizeStocktake,
}: InventoryBomStocktakeSectionProps): React.JSX.Element {
  const [pullingMode, setPullingMode] = useState<"receipts" | "exports" | null>(
    null,
  );
  const [activeStocktakeId, setActiveStocktakeId] = useState<string>("");
  const [pulledReceipts, setPulledReceipts] = useState<
    ReadonlyMap<string, number>
  >(() => new Map());
  const [pulledExports, setPulledExports] = useState<
    ReadonlyMap<
      string,
      {
        readonly bomConsumedQty: number;
        readonly wasteQty: number;
        readonly totalExportQty: number;
      }
    >
  >(() => new Map());
  const [pulledShrinkageVnd, setPulledShrinkageVnd] = useState<number | null>(
    null,
  );
  const [pulledAlert, setPulledAlert] = useState<boolean>(false);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetReason, setResetReason] = useState("");
  const [auditsModalOpen, setAuditsModalOpen] = useState(false);
  const [audits, setAudits] = useState<readonly ApiShrinkageResetAudit[]>([]);

  const latestRecord = branchStocktakes[0];
  const effectiveStocktakeId = activeStocktakeId || latestRecord?.id || "";
  const effectiveShrinkageVnd =
    pulledShrinkageVnd !== null
      ? pulledShrinkageVnd
      : (latestRecord?.shrinkageValue ?? 0);
  const isShrinkageAlert =
    pulledAlert ||
    Boolean(latestRecord?.shrinkageAlertTriggered) ||
    effectiveShrinkageVnd > 50_000_000;

  async function handlePull(mode: "receipts" | "exports"): Promise<void> {
    if (!activeBranchId) {
      toast.error("Chưa xác định được kho làm việc để kéo số liệu.");
      return;
    }
    setPullingMode(mode);
    const res = await restaurantService.pullStocktakeSummary(
      activeBranchId,
      activeStocktakeId || undefined,
      mode,
    );
    setPullingMode(null);
    if (!res.ok || !res.data) {
      toast.error(res.message || "Không thể kéo số liệu kiểm kê.");
      return;
    }
    setActiveStocktakeId(res.data.stocktakeId);
    if (mode === "receipts") {
      const next = new Map<string, number>();
      for (const r of res.data.receipts) {
        next.set(r.ingredientId, r.receiptQty);
      }
      setPulledReceipts(next);
    } else {
      const next = new Map<
        string,
        {
          readonly bomConsumedQty: number;
          readonly wasteQty: number;
          readonly totalExportQty: number;
        }
      >();
      for (const ex of res.data.exports) {
        next.set(ex.ingredientId, {
          bomConsumedQty: ex.bomConsumedQty,
          wasteQty: ex.wasteQty,
          totalExportQty: ex.totalExportQty,
        });
      }
      setPulledExports(next);
    }
    setPulledShrinkageVnd(res.data.shrinkageValue);
    setPulledAlert(res.data.shrinkageAlertTriggered);
    toast.success(res.message);
    onRefresh?.();
  }

  async function handleConfirmReset(): Promise<void> {
    if (!effectiveStocktakeId) {
      toast.error("Chưa có phiếu kiểm kê để reset khấu hao.");
      return;
    }
    if (resetReason.trim().length < 3) {
      toast.error("Vui lòng nhập lý do bắt buộc (ít nhất 3 ký tự).");
      return;
    }
    const res = await restaurantService.resetStocktakeShrinkage(
      effectiveStocktakeId,
      resetReason.trim(),
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setPulledShrinkageVnd(0);
    setPulledAlert(false);
    setResetReason("");
    setResetModalOpen(false);
    toast.success(res.message);
    onRefresh?.();
  }

  async function handleOpenAudits(): Promise<void> {
    if (!effectiveStocktakeId) {
      toast.error("Chưa có phiếu kiểm kê để xem nhật ký reset.");
      return;
    }
    const res =
      await restaurantService.listShrinkageAudits(effectiveStocktakeId);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    setAudits(res.data);
    setAuditsModalOpen(true);
  }

  const { liveShrinkageVnd, liveLossCount } = computeLiveShrinkageSummary(
    stocktakeGroups,
    countedInputs,
  );

  return (
    <>
      <TabsContent value="stocktake">
        <Stack gap="md">
          <ShrinkageMeterCard
            branchId={activeBranchId}
            extraLiveLossVnd={liveShrinkageVnd}
            refreshTrigger={branchStocktakes.length}
            onResetComplete={onRefresh}
          />

          <SurfaceBox>
            <InlineRow justify="between">
              <InlineRow>
                <Stack gap="xs">
                  <MutedText>
                    Tổng thất thoát phiên kiểm kê hiện tại (VND)
                  </MutedText>
                  <InlineRow>
                    <MetricValue>{formatVnd(liveShrinkageVnd)}</MetricValue>
                    {liveLossCount > 0 ? (
                      <Badge variant="destructive">
                        {liveLossCount} mặt hàng hao hụt
                      </Badge>
                    ) : null}
                  </InlineRow>
                </Stack>
                <Stack gap="xs">
                  <MutedText>Tổng thất thoát kỳ chốt / kéo gần nhất</MutedText>
                  <InlineRow>
                    <MetricValue>
                      {formatVnd(effectiveShrinkageVnd)}
                    </MetricValue>
                    {isShrinkageAlert ? (
                      <Badge variant="destructive">
                        <AlertTriangle className="mr-1 size-3.5" />
                        Cảnh báo thất thoát &gt; 50 triệu VND
                      </Badge>
                    ) : null}
                  </InlineRow>
                </Stack>
              </InlineRow>
              <InlineRow>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pullingMode !== null}
                  onClick={() => void handlePull("receipts")}
                >
                  <Download />
                  Kéo số Nhập hàng
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pullingMode !== null}
                  onClick={() => void handlePull("exports")}
                >
                  <Download />
                  Kéo số Xuất bán
                </Button>
                {effectiveStocktakeId ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setResetModalOpen(true)}
                    >
                      <RotateCcw />
                      Reset khấu hao
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void handleOpenAudits()}
                    >
                      <ShieldAlert />
                      Audit Log
                    </Button>
                  </>
                ) : null}
              </InlineRow>
            </InlineRow>
          </SurfaceBox>

          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>Kiểm kê & Chốt trừ tồn vật lý cuối ngày</CardTitle>
                </Stack>
                <InlineRow>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => onOpenHistoryModal()}
                  >
                    <History />
                    Lịch sử kiểm kê
                  </Button>
                  <Button size="lg" onClick={onFinalizeStocktake}>
                    <CheckSquare />
                    Chốt kiểm kê cuối ngày
                  </Button>
                </InlineRow>
              </InlineRow>
            </CardHeader>
            <CardContent>
              <InventoryStocktakeTable
                stocktakeGroups={stocktakeGroups}
                collapsedGroups={collapsedGroups}
                onToggleGroup={onToggleGroup}
                countedInputs={countedInputs}
                onUpdateCountInput={onUpdateCountInput}
                suppliers={suppliers}
                supplierSkus={supplierSkus}
                pulledReceipts={pulledReceipts}
                pulledExports={pulledExports}
                liveShrinkageVnd={liveShrinkageVnd}
              />
            </CardContent>
          </Card>
        </Stack>
      </TabsContent>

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
