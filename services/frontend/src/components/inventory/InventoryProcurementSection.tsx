import { ClipboardCheck, Plus, ShoppingCart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
  EmptyState,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  PoStatusBadge,
  RefCodeText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";

import { type PurchaseOrder } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import type { Supplier } from "@/src/types/restaurant";
import { formatDateTimeVn, formatDateVn } from "./inventoryHelpers";

/** Props for the Purchase Orders & Suppliers procurement tab. */
export interface InventoryProcurementSectionProps {
  /** Branch purchase orders list. */
  readonly branchPurchaseOrders: readonly PurchaseOrder[];
  /** Signed suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Optional lookup map of ingredientId -> restaurant internal SKU. */
  readonly ingredientSkuById?: ReadonlyMap<string, string>;
  /** Opens Add Supplier modal. */
  readonly onOpenCreateSupplierModal: () => void;
  /** Opens Create PO modal. */
  readonly onOpenCreatePoModal: () => void;
  /** Opens Receive PO modal for a given order. */
  readonly onOpenReceivePoModal: (po: PurchaseOrder) => void;
  /** Cancels a pending purchase order. */
  readonly onCancelPo: (poId: string) => void;
  /** True when user holds PO_MANAGE permission. */
  readonly canManagePo?: boolean;
  /** True when user holds SUPPLIER_MANAGE permission. */
  readonly canManageSuppliers?: boolean;
}

/** Renders the Procurement (PO & Suppliers) tab inside InventoryPage. */
export function InventoryProcurementSection({
  branchPurchaseOrders,
  ingredientSkuById,
  onOpenCreatePoModal,
  onOpenReceivePoModal,
  onCancelPo,
  canManagePo = true,
}: InventoryProcurementSectionProps): React.JSX.Element {
  return (
    <>
      <TabsContent value="procurement">
        <Stack gap="lg">
          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>Phiếu đặt hàng & Kiểm đếm nhập kho (PO)</CardTitle>
                </Stack>
                {canManagePo ? (
                  <Button onClick={onOpenCreatePoModal}>
                    <Plus />
                    Tạo phiếu đặt hàng
                  </Button>
                ) : null}
              </InlineRow>
            </CardHeader>
            <CardContent>
              {branchPurchaseOrders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingCart />}
                  title="Chưa có phiếu đặt hàng nào"
                  description={
                    "Nhấn Tạo phiếu đặt hàng để đặt nguyên liệu " +
                    "từ nhà cung cấp đã ký kết."
                  }
                />
              ) : (
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã phiếu</TableHead>
                        <TableHead>Nhà cung cấp</TableHead>
                        <TableHead>
                          <CenteredCell>Ngày đặt</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Dự kiến giao</CenteredCell>
                        </TableHead>
                        <TableHead>Chi tiết hàng đặt</TableHead>
                        <TableHead>
                          <CenteredCell>Tổng tiền</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Trạng thái</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Thao tác</CenteredCell>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {branchPurchaseOrders.map((po) => {
                        const poAmount = po.lines.reduce((sum, line) => {
                          const qty =
                            po.status === "RECEIVED"
                              ? line.receivedQty
                              : line.orderedQty;
                          return sum + qty * line.unitCost;
                        }, 0);
                        return (
                          <TableRow key={po.id}>
                            <TableCell>
                              <RefCodeText>
                                PO-{po.id.slice(0, 8).toUpperCase()}
                              </RefCodeText>
                            </TableCell>
                            <TableCell>
                              <Stack gap="xs">
                                <strong>{po.supplierName}</strong>
                                {po.note ? (
                                  <MutedText>{po.note}</MutedText>
                                ) : null}
                              </Stack>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                {formatDateVn(po.orderDate)}
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                {formatDateVn(po.expectedDate)}
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <Stack gap="xs">
                                {po.lines.map((line) => {
                                  const internalSku = ingredientSkuById?.get(
                                    line.ingredientId,
                                  );
                                  return (
                                    <span key={line.ingredientId}>
                                      {internalSku ? (
                                        <Badge
                                          variant="outline"
                                          className="mr-1 font-mono text-xs"
                                        >
                                          {internalSku}
                                        </Badge>
                                      ) : null}
                                      {line.ingredientName}: đặt{" "}
                                      <strong>
                                        {line.orderedQty} {line.unit}
                                      </strong>
                                      {line.supplierSku ? (
                                        <MutedText>
                                          {" "}
                                          (SKU NCC: {line.supplierSku})
                                        </MutedText>
                                      ) : null}
                                      {po.status === "RECEIVED"
                                        ? ` · thực nhận ` +
                                          `${line.receivedQty} ` +
                                          `${line.unit}`
                                        : ""}
                                    </span>
                                  );
                                })}
                              </Stack>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <MetricValue>{formatVnd(poAmount)}</MetricValue>
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <PoStatusBadge status={po.status} />
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                {po.status === "PENDING" && canManagePo ? (
                                  <InlineRow>
                                    <Button
                                      size="sm"
                                      onClick={() => onOpenReceivePoModal(po)}
                                    >
                                      <ClipboardCheck />
                                      Kiểm đếm & Nhập kho
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => onCancelPo(po.id)}
                                    >
                                      Hủy phiếu
                                    </Button>
                                  </InlineRow>
                                ) : (
                                  <MutedText>
                                    {po.receivedAt
                                      ? `Post ${formatDateTimeVn(po.receivedAt)}`
                                      : "Đã đóng"}
                                  </MutedText>
                                )}
                              </CenteredCell>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              )}
            </CardContent>
          </Card>
        </Stack>
      </TabsContent>
    </>
  );
}
