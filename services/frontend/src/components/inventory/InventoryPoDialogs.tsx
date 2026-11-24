import {
  ClipboardCheck,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";


import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  CenteredCell,
  CenteredFormDialog,
  CompactNumberField,
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  PoLineRowGrid,
  Stack,
  StockVarianceBadge,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import {
  computeAvailableStock,
} from "@/src/services/MockRestaurantService";
import {
  type Ingredient,
  type PurchaseOrder,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import type { Supplier } from "@/src/types/restaurant";
import { type PoDraftLine, formatDateVn } from "./inventoryHelpers";

/** Props for Create PO and Receive PO goods-receipt dialogs. */
export interface InventoryPoDialogsProps {
  /** Active branch name. */
  readonly activeBranchName: string;
  /** Suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** PO modal open state. */
  readonly poModalOpen: boolean;
  /** PO modal open setter. */
  readonly setPoModalOpen: (open: boolean) => void;
  /** Selected supplier id. */
  readonly poSupplierId: string;
  /** Supplier id setter. */
  readonly setPoSupplierId: (v: string) => void;
  /** Delivery note. */
  readonly poNote: string;
  /** Delivery note setter. */
  readonly setPoNote: (v: string) => void;
  /** PO order date (YYYY-MM-DD). */
  readonly poOrderDate: string;
  /** PO order date setter. */
  readonly setPoOrderDate: (v: string) => void;
  /** PO expected delivery date (YYYY-MM-DD). */
  readonly poExpectedDate: string;
  /** PO expected date setter. */
  readonly setPoExpectedDate: (v: string) => void;
  /** PO draft line items. */
  readonly poDraftLines: readonly PoDraftLine[];
  /** Adds a new draft line row. */
  readonly onAddPoDraftRow: () => void;
  /** Updates a draft line row. */
  readonly onUpdatePoDraftLine: (
    rowKey: string,
    patch: Partial<Pick<PoDraftLine, "ingredientId" | "orderedQty" | "unitCost">>,
  ) => void;
  /** Removes a draft line row. */
  readonly onRemovePoDraftRow: (rowKey: string) => void;
  /** Total estimated PO value in VND. */
  readonly draftPoTotal: number;
  /** PO form errors. */
  readonly poErrors: ReadonlyMap<string, string>;
  /** PO errors setter. */
  readonly setPoErrors: React.Dispatch<React.SetStateAction<Map<string, string>>>;
  /** PO submit handler. */
  readonly onSubmitPurchaseOrder: () => void;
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

/** Renders Create PO and Receive PO goods-receipt modals. */
export function InventoryPoDialogs(p: InventoryPoDialogsProps): React.JSX.Element {
  const {
    activeBranchName, suppliers, branchIngredients, clearFieldError,
    poModalOpen, setPoModalOpen, poSupplierId, setPoSupplierId,
    poNote, setPoNote, poOrderDate, setPoOrderDate,
    poExpectedDate, setPoExpectedDate, poDraftLines, onAddPoDraftRow,
    onUpdatePoDraftLine, onRemovePoDraftRow, draftPoTotal,
    poErrors, setPoErrors, onSubmitPurchaseOrder,
    receivePoTarget, setReceivePoTarget, receiptInputs,
    onUpdateReceiptInput, receiptExpiries, onUpdateReceiptExpiry,
    receiptActualTotal, onConfirmReceivePo,
  } = p;
  return (
    <>
      <CenteredFormDialog
        open={poModalOpen}
        onOpenChange={setPoModalOpen}
        size="lg"
        title="Tạo phiếu đặt hàng Nhà cung cấp (PO)"
        description={
          `Chi nhánh nhận: ${activeBranchName}. ` +
          "Hàng chỉ cộng tồn sau khi kiểm đếm thực nhận."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setPoModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={onSubmitPurchaseOrder}>
              Tạo phiếu đặt hàng
            </Button>
          </>
        }
      >
        <Stack gap="md">
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="po-sup">Nhà cung cấp đã ký kết</Label>
              <FullWidthSelectBox>
                <Select
                  value={poSupplierId}
                  onValueChange={(val) => {
                    if (val !== null) {
                      setPoSupplierId(val);
                      clearFieldError(setPoErrors, "supplierId");
                    }
                  }}
                >
                  <SelectTrigger
                    id="po-sup"
                    aria-invalid={poErrors.has("supplierId")}
                  >
                    <SelectValue>
                      {suppliers.find((s) => s.id === poSupplierId)
                        ?.name ?? "Chọn nhà cung cấp..."}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((sup) => (
                      <SelectItem key={sup.id} value={sup.id}>
                        {sup.name} ({sup.contractCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
              <FormFieldError message={poErrors.get("supplierId")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="po-note">Ghi chú giao hàng</Label>
              <Input
                id="po-note"
                placeholder="Nhập ghi chú giao hàng (nếu có)..."
                value={poNote}
                onChange={(e) => setPoNote(e.target.value)}
              />
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="po-order-date">Ngày đặt hàng</Label>
              <DatePickerField
                id="po-order-date"
                value={poOrderDate}
                invalid={poErrors.has("orderDate")}
                onChange={(nextYmd) => {
                  setPoOrderDate(nextYmd);
                  clearFieldError(setPoErrors, "orderDate");
                  clearFieldError(setPoErrors, "expectedDate");
                }}
              />
              <FormFieldError message={poErrors.get("orderDate")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="po-exp-date">Ngày giao dự kiến</Label>
              <DatePickerField
                id="po-exp-date"
                value={poExpectedDate}
                invalid={poErrors.has("expectedDate")}
                onChange={(nextYmd) => {
                  setPoExpectedDate(nextYmd);
                  clearFieldError(setPoErrors, "expectedDate");
                }}
              />
              <FormFieldError message={poErrors.get("expectedDate")} />
            </Stack>
          </FormTwoColGrid>

          <Stack gap="sm">
            <InlineRow justify="between">
              <Label>Danh sách nguyên liệu cần đặt</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onAddPoDraftRow}
              >
                <Plus />
                Thêm dòng hàng
              </Button>
            </InlineRow>

            {poDraftLines.map((row) => {
              const chosenIng = branchIngredients.find(
                (i) => i.id === row.ingredientId,
              );
              return (
                <PoLineRowGrid key={row.rowKey}>
                  <Stack gap="xs">
                    <Label>Nguyên liệu</Label>
                    <FullWidthSelectBox>
                      <Select
                        value={row.ingredientId}
                        onValueChange={(val) => {
                          if (val !== null) {
                            onUpdatePoDraftLine(row.rowKey, {
                              ingredientId: val,
                            });
                          }
                        }}
                      >
                        <SelectTrigger
                          aria-invalid={poErrors.has(
                            `${row.rowKey}:ingredientId`,
                          )}
                        >
                          <SelectValue>
                            {chosenIng
                              ? `${chosenIng.name} (${chosenIng.unit})`
                              : "Chọn nguyên liệu..."}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {branchIngredients.map((ing) => (
                            <SelectItem key={ing.id} value={ing.id}>
                              {ing.name} ({ing.unit} — còn{" "}
                              {computeAvailableStock(ing)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FullWidthSelectBox>
                    <FormFieldError
                      message={poErrors.get(`${row.rowKey}:ingredientId`)}
                    />
                  </Stack>

                  <Stack gap="xs">
                    <Label>
                      SL đặt {chosenIng ? `(${chosenIng.unit})` : ""}
                    </Label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      placeholder="Nhập SL..."
                      aria-invalid={poErrors.has(`${row.rowKey}:orderedQty`)}
                      value={row.orderedQty}
                      onChange={(e) =>
                        onUpdatePoDraftLine(row.rowKey, {
                          orderedQty: e.target.value,
                        })
                      }
                    />
                    <FormFieldError
                      message={poErrors.get(`${row.rowKey}:orderedQty`)}
                    />
                  </Stack>

                  <Stack gap="xs">
                    <Label>Đơn giá nhập (đ)</Label>
                    <Input
                      type="number"
                      step="1000"
                      min="0"
                      placeholder="Nhập đơn giá..."
                      aria-invalid={poErrors.has(`${row.rowKey}:unitCost`)}
                      value={row.unitCost}
                      onChange={(e) =>
                        onUpdatePoDraftLine(row.rowKey, {
                          unitCost: e.target.value,
                        })
                      }
                    />
                    <FormFieldError
                      message={poErrors.get(`${row.rowKey}:unitCost`)}
                    />
                  </Stack>

                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={poDraftLines.length <= 1}
                    aria-label="Xóa dòng nguyên liệu"
                    onClick={() => onRemovePoDraftRow(row.rowKey)}
                  >
                    <Trash2 />
                  </Button>
                </PoLineRowGrid>
              );
            })}

            <SurfaceBox>
              <InlineRow justify="between">
                <MutedText>Tổng giá trị phiếu đặt hàng dự kiến</MutedText>
                <MetricValue>{formatVnd(draftPoTotal)}</MetricValue>
              </InlineRow>
            </SurfaceBox>
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={receivePoTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReceivePoTarget(null);
          }
        }}
        size="lg"
        title={`Kiểm đếm & Post nhập kho — ${receivePoTarget?.id ?? ""}`}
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
              <Table>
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
                        <TableCell>
                          <strong>{line.ingredientName}</strong>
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
                            <CompactNumberField>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                placeholder="Nhập..."
                                value={
                                  receiptInputs.get(line.ingredientId) ?? ""
                                }
                                onChange={(e) =>
                                  onUpdateReceiptInput(
                                    line.ingredientId,
                                    e.target.value,
                                  )
                                }
                              />
                            </CompactNumberField>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <DatePickerField
                            value={
                              receiptExpiries.get(line.ingredientId) ?? ""
                            }
                            placeholder="HSD NCC..."
                            onChange={(nextYmd) =>
                              onUpdateReceiptExpiry(line.ingredientId, nextYmd)
                            }
                          />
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
                          <CenteredCell>
                            {formatVnd(line.unitCost)}
                          </CenteredCell>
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
    </>
  );
}
