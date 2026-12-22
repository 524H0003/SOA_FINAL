import { ArrowLeft, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { computeAvailableStock } from "@/src/services/real-service/utils";
import {
  type Ingredient,
  type Supplier,
  type SupplierSkuMapping,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { findSavedSupplierSku, type PoDraftLine } from "../inventoryHelpers";

/** Props for full-screen Supplier Purchase Order (PO) creation view. */
export interface InventoryPoCreateViewProps {
  /** Active branch name. */
  readonly activeBranchName: string;
  /** Suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Branch ingredients list. */
  readonly branchIngredients: readonly Ingredient[];
  /** Mapped external supplier SKUs for auto-filling by (supplier, ingredient). */
  readonly supplierSkus?: readonly SupplierSkuMapping[];
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Selected supplier id. */
  readonly poSupplierId: string;
  /** Supplier id setter (with auto-fill of mapped supplier SKUs). */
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
    patch: Partial<
      Pick<
        PoDraftLine,
        "ingredientId" | "supplierSku" | "orderedQty" | "unitCost"
      >
    >,
  ) => void;
  /** Removes a draft line row. */
  readonly onRemovePoDraftRow: (rowKey: string) => void;
  /** Total estimated PO value in VND. */
  readonly draftPoTotal: number;
  /** PO form errors. */
  readonly poErrors: ReadonlyMap<string, string>;
  /** PO errors setter. */
  readonly setPoErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** Returns from full-screen PO form back to Inventory tabs. */
  readonly onCancel: () => void;
  /** PO submit handler. */
  readonly onSubmitPurchaseOrder: () => void;
}

/** Full-screen PO creation workspace for building multi-line purchase orders. */
export function InventoryPoCreateView(
  p: InventoryPoCreateViewProps,
): React.JSX.Element {
  const {
    suppliers,
    branchIngredients,
    supplierSkus = [],
    clearFieldError,
    poSupplierId,
    setPoSupplierId,
    poNote,
    setPoNote,
    poOrderDate,
    setPoOrderDate,
    poExpectedDate,
    setPoExpectedDate,
    poDraftLines,
    onAddPoDraftRow,
    onUpdatePoDraftLine,
    onRemovePoDraftRow,
    draftPoTotal,
    poErrors,
    setPoErrors,
    onCancel,
    onSubmitPurchaseOrder,
  } = p;

  const sortedSuppliers = suppliers
    .filter((s) => s.isActive)
    .slice()
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const selectedSup = sortedSuppliers.find((s) => s.id === poSupplierId);
  const selectedSupLabel = selectedSup
    ? `${selectedSup.isPrimary ? "★ NCC Chính" : "NCC Dự phòng"} — ${selectedSup.name}`
    : "Chọn nhà cung cấp...";

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft />
          Quay lại Quản lý Kho
        </Button>
        <Button onClick={onSubmitPurchaseOrder}>Tạo phiếu đặt hàng</Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <CardTitle>Tạo phiếu đặt hàng Nhà cung cấp (PO)</CardTitle>
          <CardDescription>
            Hàng chỉ cộng tồn sau khi xác nhận nhập kho. kiểm đếm thực nhận.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                      <SelectValue>{selectedSupLabel}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {sortedSuppliers.map((sup) => (
                        <SelectItem key={sup.id} value={sup.id}>
                          {sup.isPrimary ? "★ NCC Chính" : "NCC Dự phòng"} —{" "}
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
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <Stack gap="xs">
              <CardTitle>
                Danh sách nguyên liệu cần đặt ({poDraftLines.length} dòng)
              </CardTitle>
              <CardDescription>
                Thêm nhiều mặt hàng, nhập số lượng đặt và đơn giá nhập dự kiến.
              </CardDescription>
            </Stack>
            <Button type="button" variant="outline" onClick={onAddPoDraftRow}>
              <Plus />
              Thêm dòng hàng
            </Button>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nguyên liệu</TableHead>
                    <TableHead>Mã SKU NCC (*)</TableHead>
                    <TableHead>Số lượng đặt</TableHead>
                    <TableHead>Đơn giá nhập (đ)</TableHead>
                    <TableHead>
                      <CenteredCell>Thành tiền</CenteredCell>
                    </TableHead>
                    <TableHead>
                      <CenteredCell>Xóa</CenteredCell>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {poDraftLines.map((row) => {
                    const chosenIng = branchIngredients.find(
                      (i) => i.id === row.ingredientId,
                    );
                    const qtyNum = Number(row.orderedQty) || 0;
                    const costNum = Number(row.unitCost) || 0;
                    const lineTotal = Math.max(0, qtyNum * costNum);
                    const savedSku = findSavedSupplierSku(
                      supplierSkus,
                      poSupplierId,
                      row.ingredientId,
                    );
                    const matchesSaved = savedSku.length > 0;
                    return (
                      <TableRow key={row.rowKey}>
                        <TableCell>
                          <Stack gap="xs">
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
                                      {ing.sku ? `[${ing.sku}] ` : ""}
                                      {ing.name} · Tồn:{" "}
                                      {computeAvailableStock(ing)} {ing.unit}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FullWidthSelectBox>
                            {chosenIng?.sku ? (
                              <MutedText>
                                SKU nhà hàng: {chosenIng.sku}
                              </MutedText>
                            ) : null}
                            <FormFieldError
                              message={poErrors.get(
                                `${row.rowKey}:ingredientId`,
                              )}
                            />
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack gap="xs">
                            <Input
                              readOnly
                              placeholder="Tự động điền từ ánh xạ IT Admin"
                              className="bg-muted/50 cursor-not-allowed font-mono uppercase"
                              aria-invalid={poErrors.has(
                                `${row.rowKey}:supplierSku`,
                              )}
                              value={savedSku}
                            />
                            {matchesSaved ? (
                              <Badge
                                variant="secondary"
                                className="w-fit text-xs"
                              >
                                Đã ánh xạ sẵn theo NCC
                              </Badge>
                            ) : row.ingredientId && poSupplierId ? (
                              <span className="text-destructive text-xs font-medium">
                                Nguyên liệu chưa được Quản trị hệ thống ánh xạ
                                mã SKU cho NCC này
                              </span>
                            ) : (
                              <MutedText>Chọn NCC &amp; nguyên liệu</MutedText>
                            )}
                            <FormFieldError
                              message={poErrors.get(
                                `${row.rowKey}:supplierSku`,
                              )}
                            />
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack gap="xs">
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder={
                                chosenIng
                                  ? `SL (${chosenIng.unit})`
                                  : "Nhập SL..."
                              }
                              aria-invalid={poErrors.has(
                                `${row.rowKey}:orderedQty`,
                              )}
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
                        </TableCell>
                        <TableCell>
                          <Stack gap="xs">
                            <Input
                              type="number"
                              step="1000"
                              min="0"
                              placeholder="Nhập đơn giá..."
                              aria-invalid={poErrors.has(
                                `${row.rowKey}:unitCost`,
                              )}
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
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            <MetricValue>{formatVnd(lineTotal)}</MetricValue>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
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
                <MutedText>Tổng giá trị phiếu đặt hàng dự kiến</MutedText>
                <MetricValue>{formatVnd(draftPoTotal)}</MetricValue>
              </InlineRow>
            </SurfaceBox>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}

/** Renders Receive PO goods-receipt inspection modal. */
