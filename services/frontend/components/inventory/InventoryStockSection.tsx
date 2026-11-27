import {
  Plus,
  ShoppingCart,
} from "lucide-react";
import { Fragment } from "react";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
  CenteredCell,
  InlineRow,
  LargeTableBox,
  MetricValue,
  SearchField,
  Stack,
  StocktakeGroupRow,
} from "@/components/layout/LayoutPrimitives";
import {
  computeAvailableStock,
} from "@/src/services/MockRestaurantService";



import {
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
                        <CardTitle>
                          Danh mục Nguyên liệu & Tồn thực tế
                        </CardTitle>
                        <CardDescription>
                          Khả dụng = Tồn vật lý - Đang giữ (Hold) - Đã dùng trong
                          ngày. Hàng đặt NCC chỉ cộng tồn sau khi kiểm đếm
                          nhập kho.
                        </CardDescription>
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
                      <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
                        <EmptyHeader>
                          <EmptyMedia variant="icon"><ShoppingCart /></EmptyMedia>
                          <EmptyTitle>Không tìm thấy nguyên liệu phù hợp</EmptyTitle>
                          <EmptyDescription>Thử xóa từ khóa tìm kiếm hoặc bấm Thêm nguyên liệu để bổ sung mặt hàng mới.</EmptyDescription>
                        </EmptyHeader>
                      </Empty>
                    ) : (
                      <LargeTableBox>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Nguyên liệu</TableHead>
                              <TableHead>
                                <CenteredCell>Đơn vị</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Tồn vật lý</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Đang giữ</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Đã dùng ngày</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Khả dụng</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Trạng thái</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Đặt hàng</CenteredCell>
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {stockGroups.map((group) => {
                              const isCollapsed = collapsedStockGroups.has(
                                group.name,
                              );
                              return (
                                <Fragment key={group.name}>
                                  <StocktakeGroupRow
                                    title={group.name}
                                    colSpan={8}
                                    collapsed={isCollapsed}
                                    onToggle={() =>
                                      onToggleGroup(group.name)
                                    }
                                  />
                                  {isCollapsed
                                    ? null
                                    : group.items.map((ing) => {
                                        const avail = computeAvailableStock(ing);
                                        const isLow = avail <= ing.minThreshold;
                                        const pendingQty =
                                          pendingQtyByIngredient.get(ing.id) ??
                                          0;
                                        return (
                                          <TableRow key={ing.id}>
                                            <TableCell>
                                              <strong>{ing.name}</strong>
                                            </TableCell>
                                            <TableCell>
                                              <CenteredCell>
                                                {ing.unit}
                                              </CenteredCell>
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
                                                  {ing.hold}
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
                                                <MetricValue>
                                                  {avail}
                                                </MetricValue>
                                              </CenteredCell>
                                            </TableCell>
                                            <TableCell>
                                              <CenteredCell>
                                                <Badge
                                                  variant={
                                                    isLow
                                                      ? "destructive"
                                                      : "secondary"
                                                  }
                                                >
                                                  {isLow
                                                    ? "Sắp hết"
                                                    : "Đủ hàng"}
                                                </Badge>
                                                {pendingQty > 0 ? (
                                                  <Badge variant="outline">
                                                    Đang về +{pendingQty}{" "}
                                                    {ing.unit}
                                                  </Badge>
                                                ) : null}
                                              </CenteredCell>
                                            </TableCell>
                                            <TableCell>
                                              <CenteredCell>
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
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
    </>
  );
}
