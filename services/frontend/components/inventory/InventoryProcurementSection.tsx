import {
  ClipboardCheck,
  Plus,
  ShoppingCart,
} from "lucide-react";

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
  MutedText,
  PoStatusBadge,
  RefCodeText,
  Stack,
} from "@/components/layout/LayoutPrimitives";


import {
  type PurchaseOrder,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import type { Supplier } from "@/src/types/restaurant";
import { formatDateTimeVn, formatDateVn } from "./inventoryHelpers";

/** Props for the Purchase Orders & Suppliers procurement tab. */
export interface InventoryProcurementSectionProps {
  /** Branch purchase orders list. */
  readonly branchPurchaseOrders: readonly PurchaseOrder[];
  /** Signed suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Opens Add Supplier modal. */
  readonly onOpenCreateSupplierModal: () => void;
  /** Opens Create PO modal. */
  readonly onOpenCreatePoModal: () => void;
  /** Opens Receive PO modal for a given order. */
  readonly onOpenReceivePoModal: (po: PurchaseOrder) => void;
  /** Cancels a pending purchase order. */
  readonly onCancelPo: (poId: string) => void;
}

/** Renders the Procurement (PO & Suppliers) tab inside InventoryPage. */
export function InventoryProcurementSection({
  branchPurchaseOrders,
  suppliers,
  onOpenCreateSupplierModal,
  onOpenCreatePoModal,
  onOpenReceivePoModal,
  onCancelPo,
}: InventoryProcurementSectionProps): React.JSX.Element {
  return (
    <>
              <TabsContent value="procurement">
                <Stack gap="lg">
                  <Card>
                    <CardHeader>
                      <InlineRow justify="between">
                        <Stack gap="xs">
                          <CardTitle>
                            Phiếu đặt hàng & Kiểm đếm nhập kho (PO)
                          </CardTitle>
                          <CardDescription>
                            Bước 1: Lập phiếu đặt nhà cung cấp (chưa cộng kho).
                            Bước 2: Hàng về đếm tay thực tế rồi Post số để cộng
                            vào tồn kho vật lý.
                          </CardDescription>
                        </Stack>
                        <Button onClick={onOpenCreatePoModal}>
                          <Plus />
                          Tạo phiếu đặt hàng
                        </Button>
                      </InlineRow>
                    </CardHeader>
                    <CardContent>
                      {branchPurchaseOrders.length === 0 ? (
                        <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
                          <EmptyHeader>
                            <EmptyMedia variant="icon"><ShoppingCart /></EmptyMedia>
                            <EmptyTitle>Chưa có phiếu đặt hàng nào tại chi nhánh này</EmptyTitle>
                            <EmptyDescription>Nhấn Tạo phiếu đặt hàng để đặt nguyên liệu từ nhà cung cấp đã ký kết.</EmptyDescription>
                          </EmptyHeader>
                        </Empty>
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
                                const poAmount = po.lines.reduce(
                                  (sum, line) => {
                                    const qty =
                                      po.status === "RECEIVED"
                                        ? line.receivedQty
                                        : line.orderedQty;
                                    return sum + qty * line.unitCost;
                                  },
                                  0,
                                );
                                return (
                                  <TableRow key={po.id}>
                                    <TableCell>
                                      <RefCodeText>{po.id}</RefCodeText>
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
                                        {po.lines.map((line) => (
                                          <span key={line.ingredientId}>
                                            {line.ingredientName}: đặt{" "}
                                            <strong>
                                              {line.orderedQty} {line.unit}
                                            </strong>
                                            {po.status === "RECEIVED"
                                              ? ` · thực nhận ` +
                                                `${line.receivedQty} ` +
                                                `${line.unit}`
                                              : ""}
                                          </span>
                                        ))}
                                      </Stack>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <MetricValue>
                                          {formatVnd(poAmount)}
                                        </MetricValue>
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        <PoStatusBadge status={po.status} />
                                      </CenteredCell>
                                    </TableCell>
                                    <TableCell>
                                      <CenteredCell>
                                        {po.status === "PENDING" ? (
                                          <InlineRow>
                                            <Button
                                              size="sm"
                                              onClick={() =>
                                                onOpenReceivePoModal(po)
                                              }
                                            >
                                              <ClipboardCheck />
                                              Kiểm đếm & Nhập kho
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() =>
                                                onCancelPo(po.id)
                                              }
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

                  <Card>
                    <CardHeader>
                      <InlineRow justify="between">
                        <Stack gap="xs">
                          <CardTitle>
                            Nhà cung cấp đã ký kết hợp đồng
                          </CardTitle>
                          <CardDescription>
                            Danh sách đầu mối cung ứng nguyên liệu chính thức của
                            hệ thống nhà hàng.
                          </CardDescription>
                        </Stack>
                        <Button
                          variant="outline"
                          onClick={onOpenCreateSupplierModal}
                        >
                          <Plus />
                          Thêm nhà cung cấp
                        </Button>
                      </InlineRow>
                    </CardHeader>
                    <CardContent>
                      <LargeTableBox>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Tên nhà cung cấp</TableHead>
                              <TableHead>
                                <CenteredCell>Mã hợp đồng</CenteredCell>
                              </TableHead>
                              <TableHead>Nhóm hàng cung ứng</TableHead>
                              <TableHead>
                                <CenteredCell>Số điện thoại</CenteredCell>
                              </TableHead>
                              <TableHead>
                                <CenteredCell>Trạng thái</CenteredCell>
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {suppliers.map((sup) => (
                              <TableRow key={sup.id}>
                                <TableCell>
                                  <strong>{sup.name}</strong>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <RefCodeText>
                                      {sup.contractCode}
                                    </RefCodeText>
                                  </CenteredCell>
                                </TableCell>
                                <TableCell>{sup.category}</TableCell>
                                <TableCell>
                                  <CenteredCell>{sup.phone}</CenteredCell>
                                </TableCell>
                                <TableCell>
                                  <CenteredCell>
                                    <Badge variant="secondary">
                                      {sup.isActive
                                        ? "Đang hợp tác"
                                        : "Tạm ngưng"}
                                    </Badge>
                                  </CenteredCell>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </LargeTableBox>
                    </CardContent>
                  </Card>
                </Stack>
              </TabsContent>
    </>
  );
}
