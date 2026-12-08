import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CenteredCell,
  CompactNumberField,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
  StockVarianceBadge,
  StocktakeGroupRow,
} from "@/src/components/layout/LayoutPrimitives";
import type { Supplier, SupplierSkuMapping } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import {
  groupSupplierSkusByIngredient,
  type StocktakeGroup,
} from "../inventoryHelpers";

/** Pull export stats stored per ingredient during active stocktake. */
export interface PulledExportStats {
  /** Consumed BOM quantity pulled from day's orders. */
  readonly bomConsumedQty: number;
  /** Recorded waste disposal quantity. */
  readonly wasteQty: number;
  /** Sum of BOM + waste exports. */
  readonly totalExportQty: number;
}

/** Props for the detail breakdown table inside End-of-Day Stocktake. */
export interface InventoryStocktakeTableProps {
  /** Grouped ingredients to count. */
  readonly stocktakeGroups: readonly StocktakeGroup[];
  /** Set of collapsed group titles. */
  readonly collapsedGroups: ReadonlySet<string>;
  /** Callback to toggle collapse state for a food group. */
  readonly onToggleGroup: (name: string) => void;
  /** Map of typed counted quantities keyed by ingredient id. */
  readonly countedInputs: ReadonlyMap<string, string>;
  /** Callback to update one counted input string. */
  readonly onUpdateCountInput: (ingId: string, val: string) => void;
  /** Contracted branch suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Mapped external supplier SKUs linked to ingredients. */
  readonly supplierSkus: readonly SupplierSkuMapping[];
  /** Pulled same-day inbound receipts keyed by ingredient id. */
  readonly pulledReceipts: ReadonlyMap<string, number>;
  /** Pulled same-day BOM + waste exports keyed by ingredient id. */
  readonly pulledExports: ReadonlyMap<string, PulledExportStats>;
  /** Live calculated total monetary shrinkage in VND across all rows. */
  readonly liveShrinkageVnd: number;
}

/** Renders detail stocktake rows with restaurant SKU, supplier SKUs, and VND loss. */
export function InventoryStocktakeTable({
  stocktakeGroups,
  collapsedGroups,
  onToggleGroup,
  countedInputs,
  onUpdateCountInput,
  suppliers,
  supplierSkus,
  pulledReceipts,
  pulledExports,
  liveShrinkageVnd,
}: InventoryStocktakeTableProps): React.JSX.Element {
  const supplierSkuMap = groupSupplierSkusByIngredient(supplierSkus, suppliers);
  return (
    <LargeTableBox>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mã SKU nhà hàng</TableHead>
            <TableHead>Nguyên liệu</TableHead>
            <TableHead>Nhà cung cấp &amp; SKU NCC</TableHead>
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
            <TableHead>
              <CenteredCell>Thất thoát (VND)</CenteredCell>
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
                  colSpan={9}
                  collapsed={isCollapsed}
                  onToggle={() => onToggleGroup(group.name)}
                />
                {isCollapsed
                  ? null
                  : group.items.map((ing) => {
                      const expected = Math.max(
                        0,
                        Number((ing.physical - ing.consumedToday).toFixed(3)),
                      );
                      const rawInput = (countedInputs.get(ing.id) ?? "").trim();
                      const parsedCount = Number(rawInput);
                      const hasInput =
                        rawInput.length > 0 &&
                        !Number.isNaN(parsedCount) &&
                        parsedCount >= 0;
                      const diff = hasInput
                        ? Number((parsedCount - expected).toFixed(3))
                        : 0;
                      const lossQty = diff < 0 ? Math.abs(diff) : 0;
                      const unitCost = ing.unitCost ?? ing.standardUnitCost ?? 0;
                      const rowLossVnd = Math.round(lossQty * unitCost);
                      const mappedSuppliers = supplierSkuMap.get(ing.id) ?? [];

                      return (
                        <TableRow key={ing.id}>
                          <TableCell>
                            <Badge variant="outline" className="font-mono text-xs">
                              {ing.sku || "—"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Stack gap="xs">
                              <span>
                                <strong>{ing.name}</strong> ({ing.unit})
                              </span>
                              <MutedText>
                                Đơn giá vốn: {formatVnd(unitCost)}/{ing.unit}
                              </MutedText>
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
                            {mappedSuppliers.length === 0 ? (
                              <MutedText>Chưa gán NCC</MutedText>
                            ) : (
                              <Stack gap="xs">
                                {mappedSuppliers.map((sup) => (
                                  <Badge
                                    key={`${sup.supplierId}-${sup.supplierSku}`}
                                    variant="secondary"
                                    className="w-fit text-xs"
                                  >
                                    {sup.supplierName} ({sup.supplierSku})
                                  </Badge>
                                ))}
                              </Stack>
                            )}
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <MetricValue>{ing.physical}</MetricValue>
                            </CenteredCell>
                          </TableCell>
                          <TableCell>
                            <CenteredCell>
                              <MetricValue>{ing.consumedToday}</MetricValue>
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
                                  value={countedInputs.get(ing.id) ?? ""}
                                  onChange={(e) =>
                                    onUpdateCountInput(ing.id, e.target.value)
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
                          <TableCell>
                            <CenteredCell>
                              <span
                                className={
                                  rowLossVnd > 0
                                    ? "text-destructive"
                                    : undefined
                                }
                              >
                                <MetricValue>{formatVnd(rowLossVnd)}</MetricValue>
                              </span>
                            </CenteredCell>
                          </TableCell>
                        </TableRow>
                      );
                    })}
              </Fragment>
            );
          })}
          <TableRow className="bg-muted/40 font-semibold">
            <TableCell colSpan={8} className="text-right">
              Tổng thất thoát kiểm kê cuối ngày (tất cả mặt hàng):
            </TableCell>
            <TableCell>
              <CenteredCell>
                <span
                  className={
                    liveShrinkageVnd > 0 ? "text-destructive" : undefined
                  }
                >
                  <MetricValue>{formatVnd(liveShrinkageVnd)}</MetricValue>
                </span>
              </CenteredCell>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </LargeTableBox>
  );
}
