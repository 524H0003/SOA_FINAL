import { ClipboardCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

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
  CenteredFormDialog,
  DatePickerField,
  FormTwoColGrid,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
  StockVarianceBadge,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { type Ingredient, type PurchaseOrder } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateVn } from "../inventoryHelpers";

/**
 * Props for the supplier, receipt and PO dialogs rendered inside Inventory
 * tabs.
 */
export interface InventoryPoDialogsProps {
  /** Branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Target PO currently being received, or null. */
  readonly receivePoTarget: PurchaseOrder | null;
  /** Target PO setter. */
  readonly setReceivePoTarget: (po: PurchaseOrder | null) => void;
  /** Hand-counted receipt inputs keyed by ingredient id. */
  readonly receiptInputs: ReadonlyMap<string, string>;
  /** Updates receipt count input. */
  readonly onUpdateReceiptInput: (ingredientId: string, val: string) => void;
  /** Supplier primary expiry dates keyed by ingredient id. */
  readonly receiptExpiries: ReadonlyMap<string, string>;
  /** Updates supplier primary expiry date for a received ingredient. */
  readonly onUpdateReceiptExpiry: (ingredientId: string, val: string) => void;
  /** Total actual receipt value in VND. */
  readonly receiptActualTotal: number;
  /** Confirms receipt and posts to stock. */
  readonly onConfirmReceivePo: () => void;
}

/**
 * Full-screen Supplier Purchase Order creation workspace supporting large
 * multi-row item lists cleanly without modal cramping.
 */
export function InventoryPoDialogs(
  p: InventoryPoDialogsProps,
): React.JSX.Element {
  const {
    branchIngredients,
    receivePoTarget,
    setReceivePoTarget,
    receiptInputs,
    onUpdateReceiptInput,
    receiptExpiries,
    onUpdateReceiptExpiry,
    receiptActualTotal,
    onConfirmReceivePo,
  } = p;
  const skuByIng = new Map(
    branchIngredients.map((ing) => [ing.id, ing.sku ?? ""]),
  );
  const shortPoCode = receivePoTarget
    ? `PO-${receivePoTarget.id.slice(0, 8).toUpperCase()}`
    : "";
  return (
    <CenteredFormDialog
      open={receivePoTarget !== null}
      onOpenChange={(open) => {
        if (!open) {
          setReceivePoTarget(null);
        }
      }}
      size="xl"
      title={`Kiểm đếm & Xác nhận nhập kho — ${shortPoCode}`}
      description={
        "Quản lý tự đếm tay số lượng hàng thực nhận từ " +
        "nhà cung cấp trước khi cộng tồn vào DB."
      }
      footer={
        <>
          <Button variant="outline" onClick={() => setReceivePoTarget(null)}>
            Hủy
          </Button>
          <Button onClick={onConfirmReceivePo}>
            <ClipboardCheck />
            Xác nhận nhập kho (Cộng tồn)
          </Button>
        </>
      }
    >
      {receivePoTarget ? (
        <Stack gap="md">
          <SurfaceBox>
            <FormTwoColGrid>
              <Stack gap="xs">
                <MutedText>Nhà cung cấp</MutedText>
                <strong>{receivePoTarget.supplierName}</strong>
              </Stack>
              <Stack gap="xs">
                <MutedText>Ngày đặt / Dự kiến</MutedText>
                <strong>
                  {formatDateVn(receivePoTarget.orderDate)} →{" "}
                  {formatDateVn(receivePoTarget.expectedDate)}
                </strong>
              </Stack>
            </FormTwoColGrid>
          </SurfaceBox>

          <LargeTableBox>
            <Table className="w-full text-sm [&_td]:px-2 [&_td]:py-2.5 [&_th]:px-2 [&_th]:py-2.5">
              <TableHeader>
                <TableRow>
                  <TableHead>Nguyên liệu</TableHead>
                  <TableHead>
                    <CenteredCell>SL đã đặt</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Số đếm thực nhận</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>HSD gốc lô nhập</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Chênh lệch</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Đơn giá</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Thành tiền</CenteredCell>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receivePoTarget.lines.map((line) => {
                  const rawVal = (
                    receiptInputs.get(line.ingredientId) ?? ""
                  ).trim();
                  const parsedVal = Number(rawVal);
                  const hasInput =
                    rawVal.length > 0 &&
                    !Number.isNaN(parsedVal) &&
                    parsedVal >= 0;
                  const diff = hasInput
                    ? Number((parsedVal - line.orderedQty).toFixed(3))
                    : 0;
                  const lineMoney = hasInput ? parsedVal * line.unitCost : 0;

                  return (
                    <TableRow key={line.ingredientId}>
                      <TableCell className="max-w-[190px] whitespace-normal">
                        <Stack gap="xs">
                          <strong className="leading-snug">
                            {line.ingredientName}
                          </strong>
                          <span className="text-muted-foreground text-xs leading-tight break-words">
                            SKU: {skuByIng.get(line.ingredientId) || "—"}
                            {line.supplierSku
                              ? ` · NCC: ${line.supplierSku}`
                              : ""}
                          </span>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <MetricValue>
                            {line.orderedQty} {line.unit}
                          </MetricValue>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <div className="w-24">
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="Nhập..."
                              value={receiptInputs.get(line.ingredientId) ?? ""}
                              onChange={(e) =>
                                onUpdateReceiptInput(
                                  line.ingredientId,
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <div className="w-36">
                          <DatePickerField
                            value={receiptExpiries.get(line.ingredientId) ?? ""}
                            placeholder="HSD NCC..."
                            onChange={(nextYmd) =>
                              onUpdateReceiptExpiry(line.ingredientId, nextYmd)
                            }
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <StockVarianceBadge
                            hasInput={hasInput}
                            diff={diff}
                            unit={line.unit}
                          />
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>{formatVnd(line.unitCost)}</CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <MetricValue>
                            {hasInput ? formatVnd(lineMoney) : "—"}
                          </MetricValue>
                        </CenteredCell>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </LargeTableBox>

          <SurfaceBox>
            <InlineRow justify="between">
              <MutedText>Tổng tiền thanh toán NCC theo thực nhận</MutedText>
              <MetricValue>{formatVnd(receiptActualTotal)}</MetricValue>
            </InlineRow>
          </SurfaceBox>
        </Stack>
      ) : null}
    </CenteredFormDialog>
  );
}
