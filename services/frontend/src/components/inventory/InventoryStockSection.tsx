import { Plus, ShoppingCart } from "lucide-react";
import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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

import { type StocktakeGroup } from "./inventoryHelpers";

/** Props for the branch stock & low-stock alert tab. */
export interface InventoryStockSectionProps {
  /** Search input value. */
  readonly query: string;
  /** Search input change handler. */
  readonly onQueryChange: (val: string) => void;
  /** Grouped ingredients filtered by search query. */
  readonly stockGroups: readonly StocktakeGroup[];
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
  collapsedStockGroups,
  onToggleGroup,
  pendingQtyByIngredient,
  onOpenCreateIngredientModal,
  onOpenCreatePoModal,
}: InventoryStockSectionProps): React.JSX.Element {
  return (
    <>
      <TabsContent value="stock">
        <Card>
          <CardHeader>
            <InlineRow justify="between">
              <Stack gap="xs">
                <CardTitle>Danh mục Nguyên liệu & Tồn thực tế</CardTitle>
              </Stack>
              <InlineRow>
                <SearchField
                  placeholder="Tìm nguyên liệu..."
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
                      <TableHead>Nguyên liệu</TableHead>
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
                            colSpan={8}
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
                                return (
                                  <TableRow key={ing.id}>
                                    <TableCell>
                                      <strong>{ing.name}</strong>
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
