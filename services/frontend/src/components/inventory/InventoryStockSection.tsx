import { Plus, ShoppingCart } from "lucide-react";
import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  EmptyState,
  InlineRow,
  LargeTableBox,
  MetricValue,
  SearchField,
  Stack,
  StocktakeGroupRow,
} from "@/src/components/layout/LayoutPrimitives";
import { computeAvailableStock } from "@/src/services/real-service/utils";
import type {
  Supplier,
  SupplierSkuMapping,
  Warehouse,
} from "@/src/types/restaurant";

import {
  groupSupplierSkusByIngredient,
  type StocktakeGroup,
} from "./inventoryHelpers";

/** Props for the branch stock & low-stock alert tab. */
export interface InventoryStockSectionProps {
  /** Search input value. */
  readonly query: string;
  /** Search input change handler. */
  readonly onQueryChange: (val: string) => void;
  /** Grouped ingredients filtered by search query. */
  readonly stockGroups: readonly StocktakeGroup[];
  /** Branch warehouses (Kho Chính, Bếp, Bar) for dropdown filtering. */
  readonly warehouses?: readonly Warehouse[];
  /** Selected warehouse id ("ALL" or specific warehouse UUID). */
  readonly selectedWarehouseId?: string;
  /** Warehouse dropdown change handler. */
  readonly onSelectWarehouse?: (warehouseId: string) => void;
  /** Contracted suppliers used to display mapped supplier names per SKU. */
  readonly suppliers?: readonly Supplier[];
  /** Many-to-one external supplier SKU mappings across all suppliers. */
  readonly supplierSkus?: readonly SupplierSkuMapping[];
  /** Set of collapsed group names. */
  readonly collapsedStockGroups: ReadonlySet<string>;
  /** Toggles collapsed state for a category group. */
  readonly onToggleGroup: (name: string) => void;
  /** Pending PO quantities keyed by ingredient id. */
  readonly pendingQtyByIngredient: ReadonlyMap<string, number>;
  /** Opens Create Ingredient modal. */
  readonly onOpenCreateIngredientModal: () => void;
  /** Opens Create PO modal for preselected ingredient ids. */
  readonly onOpenCreatePoModal: (ids: readonly string[]) => void;
}

/** Renders the Stock Overview tab inside InventoryPage. */
export function InventoryStockSection({
  query,
  onQueryChange,
  stockGroups,
  warehouses = [],
  selectedWarehouseId = "ALL",
  onSelectWarehouse,
  suppliers = [],
  supplierSkus = [],
  collapsedStockGroups,
  onToggleGroup,
  pendingQtyByIngredient,
  onOpenCreateIngredientModal,
  onOpenCreatePoModal,
}: InventoryStockSectionProps): React.JSX.Element {
  const supplierSkuMap = groupSupplierSkusByIngredient(supplierSkus, suppliers);
  const activeWh = warehouses.find((w) => w.id === selectedWarehouseId);
  return (
    <>
      <TabsContent value="stock">
        <Card>
          <CardHeader>
            <InlineRow justify="between">
              <Stack gap="xs">
                <CardTitle>
                  Danh mục Nguyên liệu &amp; Tồn thực tế
                  {activeWh ? ` — ${activeWh.name}` : ""}
                </CardTitle>
              </Stack>
              <InlineRow>
                {warehouses.length > 0 && onSelectWarehouse ? (
                  <div className="min-w-[210px]">
                    <Select
                      value={selectedWarehouseId}
                      onValueChange={(val) => {
                        if (val !== null) {
                          onSelectWarehouse(val);
                        }
                      }}
                    >
                      <SelectTrigger aria-label="Chọn kho hiển thị">
                        <SelectValue>
                          {activeWh
                            ? `${activeWh.name}`
                            : "Tất cả kho (Kho chính)"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">
                          Tất cả kho (Kho chính)
                        </SelectItem>
                        {warehouses.map((wh) => (
                          <SelectItem key={wh.id} value={wh.id}>
                            {wh.name} (
                            {wh.warehouseType === "MAIN" ? "Chính" : "Bếp/Bar"})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
                <SearchField
                  placeholder="Tìm tên, SKU nhà hàng, SKU NCC..."
                  value={query}
                  onChange={onQueryChange}
                />
                <Button onClick={onOpenCreateIngredientModal}>
                  <Plus />
                  Thêm nguyên liệu
                </Button>
              </InlineRow>
            </InlineRow>
          </CardHeader>
          <CardContent>
            {stockGroups.length === 0 ? (
              <EmptyState
                icon={<ShoppingCart />}
                title="Không tìm thấy nguyên liệu phù hợp"
                description={
                  "Thử xóa từ khóa tìm kiếm hoặc bấm Thêm nguyên liệu " +
                  "để bổ sung mặt hàng mới."
                }
              />
            ) : (
              <LargeTableBox>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã SKU nhà hàng</TableHead>
                      <TableHead>Nguyên liệu</TableHead>
                      <TableHead>Mã SKU theo NCC</TableHead>
                      <TableHead>Đơn vị</TableHead>
                      <TableHead>Tồn vật lý</TableHead>
                      <TableHead>Đang giữ</TableHead>
                      <TableHead>Đã dùng ngày</TableHead>
                      <TableHead>Khả dụng</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Đặt hàng</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockGroups.map((group) => {
                      const isCollapsed = collapsedStockGroups.has(group.name);
                      return (
                        <Fragment key={group.name}>
                          <StocktakeGroupRow
                            title={group.name}
                            colSpan={10}
                            collapsed={isCollapsed}
                            onToggle={() => onToggleGroup(group.name)}
                          />
                          {isCollapsed
                            ? null
                            : group.items.map((ing) => {
                                const avail = computeAvailableStock(ing);
                                const isLow = avail <= ing.minThreshold;
                                const pendingQty =
                                  pendingQtyByIngredient.get(ing.id) ?? 0;
                                const mappedSuppliers =
                                  supplierSkuMap.get(ing.id) ?? [];
                                return (
                                  <TableRow key={ing.id}>
                                    <TableCell>
                                      <Badge
                                        variant="outline"
                                        className="font-mono text-xs"
                                      >
                                        {ing.sku || "—"}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <strong>{ing.name}</strong>
                                    </TableCell>
                                    <TableCell>
                                      {mappedSuppliers.length === 0 ? (
                                        <span className="text-muted-foreground text-xs">
                                          Chưa gán SKU NCC
                                        </span>
                                      ) : (
                                        <div className="flex flex-wrap gap-1">
                                          {mappedSuppliers.map((item) => (
                                            <Badge
                                              key={`${item.supplierId}-${item.supplierSku}`}
                                              variant="secondary"
                                              className="text-xs"
                                            >
                                              {item.supplierName}:{" "}
                                              {item.supplierSku}
                                            </Badge>
                                          ))}
                                        </div>
                                      )}
                                    </TableCell>
                                    <TableCell>{ing.unit}</TableCell>
                                    <TableCell>
                                      <MetricValue>{ing.physical}</MetricValue>
                                    </TableCell>
                                    <TableCell>
                                      <MetricValue>{ing.hold}</MetricValue>
                                    </TableCell>
                                    <TableCell>
                                      <MetricValue>
                                        {ing.consumedToday}
                                      </MetricValue>
                                    </TableCell>
                                    <TableCell>
                                      <MetricValue>{avail}</MetricValue>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <Badge
                                          variant={
                                            isLow ? "destructive" : "secondary"
                                          }
                                        >
                                          {isLow ? "Sắp hết" : "Đủ hàng"}
                                        </Badge>
                                        {pendingQty > 0 ? (
                                          <Badge variant="outline">
                                            Đang về +{pendingQty} {ing.unit}
                                          </Badge>
                                        ) : null}
                                      </div>
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          onOpenCreatePoModal([ing.id])
                                        }
                                      >
                                        <ShoppingCart />
                                        Đặt hàng
                                      </Button>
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
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </>
  );
}
