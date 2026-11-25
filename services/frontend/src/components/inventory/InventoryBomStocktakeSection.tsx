import {
  CheckSquare,
  History,
} from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";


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
  CompactNumberField,
  InlineRow,
  LargeTableBox,
  MetricValue,
  Stack,
  StockVarianceBadge,
  StocktakeGroupRow,
} from "@/src/components/layout/LayoutPrimitives";





import type { StocktakeGroup } from "./inventoryHelpers";

/** Props for end-of-day stocktake tab. */
export interface InventoryBomStocktakeSectionProps {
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
  stocktakeGroups,
  collapsedGroups,
  onToggleGroup,
  countedInputs,
  onUpdateCountInput,
  branchStocktakeHistoryCount,
  onOpenHistoryModal,
  onFinalizeStocktake,
}: InventoryBomStocktakeSectionProps): React.JSX.Element {
  return (
    <>
              <TabsContent value="stocktake">
                <Card>
                  <CardHeader>
                    <InlineRow justify="between">
                      <Stack gap="xs">
                        <CardTitle>
                          Kiểm kê & Chốt trừ tồn vật lý cuối ngày
                        </CardTitle>
                        <CardDescription>
                          1 bảng thống nhất theo nhóm hàng — bấm tên nhóm để thu
                          gọn khi kiểm đếm xong, chỉ gõ ô Số đếm thực tế ở món
                          lệch.
                        </CardDescription>
                      </Stack>
                      <InlineRow>
                        <Button
                          variant="outline"
                          size="lg"
                          onClick={() => onOpenHistoryModal()}
                        >
                          <History />
                          Lịch sử kiểm kê
                          {branchStocktakeHistoryCount > 0
                            ? ` (${branchStocktakeHistoryCount})`
                            : ""}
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
                              <CenteredCell>
                                Số đếm thực tế (nếu lệch)
                              </CenteredCell>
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
                                  onToggle={() =>
                                    onToggleGroup(group.name)
                                  }
                                />
                                {isCollapsed
                                  ? null
                                  : group.items.map((ing) => {
                                      const expected = Math.max(
                                        0,
                                        Number(
                                          (
                                            ing.physical - ing.consumedToday
                                          ).toFixed(3),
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
                                        ? Number(
                                            (parsedCount - expected).toFixed(3),
                                          )
                                        : 0;

                                      return (
                                        <TableRow key={ing.id}>
                                          <TableCell>
                                            <strong>{ing.name}</strong> (
                                            {ing.unit})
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
                                              <MetricValue>
                                                {expected}
                                              </MetricValue>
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
                                                    countedInputs.get(ing.id) ??
                                                    ""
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
              </TabsContent>
    </>
  );
}
