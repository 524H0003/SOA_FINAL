import {
  AlertTriangle,
  CheckSquare,
  Download,
  History,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Fragment, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabsContent } from "@/components/ui/tabs";
import {
  CenteredCell,
  CenteredFormDialog,
  CompactNumberField,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
  StockVarianceBadge,
  StocktakeGroupRow,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import type { ApiShrinkageResetAudit } from "@/src/services/api/inventory";
import { restaurantService } from "@/src/services/restaurantService";
import type { StocktakeRecord } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateTimeVn, type StocktakeGroup } from "./inventoryHelpers";

/** Props for end-of-day stocktake tab. */
export interface InventoryBomStocktakeSectionProps {
  /** Active branch id used for creating/pulling stocktakes. */
  readonly activeBranchId?: string;
  /** Stocktake history records for displaying VND shrinkage and audits. */
  readonly branchStocktakes?: readonly StocktakeRecord[];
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

  return (
    <>
      <TabsContent value="stocktake">
        <Stack gap="md">
          <SurfaceBox>
            <InlineRow justify="between">
              <InlineRow>
                <Stack gap="xs">
                  <MutedText>Thất thoát / Khấu hao kiểm kê (VND)</MutedText>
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
              <LargeTableBox>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nguyên liệu</TableHead>
                      <TableHead>
                        <CenteredCell>Tồn sổ sách</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Đã tiêu thụ hôm nay</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Dự kiến cuối ngày</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Số đếm thực tế (nếu lệch)</CenteredCell>
                      </TableHead>
                      <TableHead>
                        <CenteredCell>Chênh lệch</CenteredCell>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stocktakeGroups.map((group) => {
                      const isCollapsed = collapsedGroups.has(group.name);
                      return (
                        <Fragment key={group.name}>
                          <StocktakeGroupRow
                            title={group.name}
                            colSpan={6}
                            collapsed={isCollapsed}
                            onToggle={() => onToggleGroup(group.name)}
                          />
                          {isCollapsed
                            ? null
                            : group.items.map((ing) => {
                                const expected = Math.max(
                                  0,
                                  Number(
                                    (ing.physical - ing.consumedToday).toFixed(
                                      3,
                                    ),
                                  ),
                                );
                                const rawInput = (
                                  countedInputs.get(ing.id) ?? ""
                                ).trim();
                                const parsedCount = Number(rawInput);
                                const hasInput =
                                  rawInput.length > 0 &&
                                  !Number.isNaN(parsedCount) &&
                                  parsedCount >= 0;
                                const diff = hasInput
                                  ? Number((parsedCount - expected).toFixed(3))
                                  : 0;

                                return (
                                  <TableRow key={ing.id}>
                                    <TableCell>
                                      <Stack gap="xs">
                                        <span>
                                          <strong>{ing.name}</strong> (
                                          {ing.unit})
                                        </span>
                                        {pulledReceipts.has(ing.id) ||
                                        pulledExports.has(ing.id) ? (
                                          <MutedText>
                                            {pulledReceipts.has(ing.id)
                                              ? `Nhập kéo: +${pulledReceipts.get(ing.id)} `
                                              : ""}
                                            {pulledExports.has(ing.id)
                                              ? `Xuất kéo: -${
                                                  pulledExports.get(ing.id)
                                                    ?.totalExportQty ?? 0
                                                }`
                                              : ""}
                                          </MutedText>
                                        ) : null}
                                      </Stack>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <MetricValue>
                                          {ing.physical}
                                        </MetricValue>
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <MetricValue>
                                          {ing.consumedToday}
                                        </MetricValue>
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <MetricValue>{expected}</MetricValue>
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <CompactNumberField>
                                          <Input
                                            type="number"
                                            step="0.1"
                                            min="0"
                                            placeholder="Nhập..."
                                            value={
                                              countedInputs.get(ing.id) ?? ""
                                            }
                                            onChange={(e) =>
                                              onUpdateCountInput(
                                                ing.id,
                                                e.target.value,
                                              )
                                            }
                                          />
                                        </CompactNumberField>
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <StockVarianceBadge
                                          hasInput={hasInput}
                                          diff={diff}
                                          unit={ing.unit}
                                        />
                                      </CenteredCell>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </LargeTableBox>
            </CardContent>
          </Card>
        </Stack>
      </TabsContent>

      <CenteredFormDialog
        open={resetModalOpen}
        onOpenChange={setResetModalOpen}
        size="md"
        title="Reset khấu hao kiểm kê về 0"
        description="Thao tác này ghi nhận bất biến vào Accounting Audit Log."
        footer={
          <>
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={() => void handleConfirmReset()}>
              Xác nhận Reset
            </Button>
          </>
        }
      >
        <Stack gap="xs">
          <Label htmlFor="shrinkage-reset-reason">
            Lý do bắt buộc (Audit Reason)
          </Label>
          <Input
            id="shrinkage-reset-reason"
            placeholder="Ví dụ: Đã đối soát hóa đơn điều chỉnh..."
            value={resetReason}
            onChange={(e) => setResetReason(e.target.value)}
          />
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={auditsModalOpen}
        onOpenChange={setAuditsModalOpen}
        size="lg"
        title="Nhật ký Audit Log Reset khấu hao"
        description="Lịch sử reset giá trị thất thoát không thể chỉnh sửa."
        footer={
          <Button variant="outline" onClick={() => setAuditsModalOpen(false)}>
            Đóng
          </Button>
        }
      >
        {audits.length === 0 ? (
          <MutedText>Chưa có bản ghi reset khấu hao nào.</MutedText>
        ) : (
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Giá trị cũ</TableHead>
                  <TableHead>Lý do</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audits.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>{formatDateTimeVn(a.reset_at)}</TableCell>
                    <TableCell>
                      {formatVnd(Number(a.previous_shrinkage_value) || 0)}
                    </TableCell>
                    <TableCell>{a.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LargeTableBox>
        )}
      </CenteredFormDialog>
    </>
  );
}
