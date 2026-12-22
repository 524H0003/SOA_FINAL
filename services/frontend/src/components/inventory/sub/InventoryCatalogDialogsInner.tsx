import { CheckSquare, ChevronDown, ChevronUp } from "lucide-react";
import { Fragment, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
  EmptyState,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  LargeTableBox,
  MetricValue,
  MutedText,
  RefCodeText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";

import { type Ingredient } from "@/src/types/restaurant";

import type { MenuItem, StocktakeRecord } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";
import { formatDateTimeVn } from "../inventoryHelpers";

/**
 * Props for supplier, stocktake and catalog dialogs rendered inside Inventory
 * tabs.
 */
export interface InventoryCatalogDialogsProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Supplier modal open state. */
  readonly supModalOpen: boolean;
  /** Supplier modal open setter. */
  readonly setSupModalOpen: (open: boolean) => void;
  /** Supplier name. */
  readonly supName: string;
  /** Supplier name setter. */
  readonly setSupName: (v: string) => void;
  /** Supplier contract code. */
  readonly supContract: string;
  /** Supplier contract setter. */
  readonly setSupContract: (v: string) => void;
  /** Supplier phone. */
  readonly supPhone: string;
  /** Supplier phone setter. */
  readonly setSupPhone: (v: string) => void;
  /** Supplier category. */
  readonly supCategory: string;
  /** Supplier category setter. */
  readonly setSupCategory: (v: string) => void;
  /** Supplier form errors. */
  readonly supErrors: ReadonlyMap<string, string>;
  /** Supplier errors setter. */
  readonly setSupErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** Supplier submit handler. */
  readonly onCreateSupplier: () => void;
  /** BOM modal open state. */
  readonly bomModalOpen: boolean;
  /** BOM modal open setter. */
  readonly setBomModalOpen: (open: boolean) => void;
  /** Selected BOM dish. */
  readonly bomDish: MenuItem | undefined;
  /** BOM ingredient id. */
  readonly bomIngId: string;
  /** BOM ingredient id setter. */
  readonly setBomIngId: (v: string) => void;
  /** Whether editing an existing BOM row. */
  readonly bomEditingExisting: boolean;
  /** Selected BOM ingredient object. */
  readonly selectedBomIngredient: Ingredient | undefined;
  /** Available ingredients pool for BOM. */
  readonly bomIngredientPool: readonly Ingredient[];
  /** BOM quantity input. */
  readonly bomQty: string;
  /** BOM quantity setter. */
  readonly setBomQty: (v: string) => void;
  /** BOM form errors. */
  readonly bomErrors: ReadonlyMap<string, string>;
  /** BOM errors setter. */
  readonly setBomErrors: React.Dispatch<
    React.SetStateAction<Map<string, string>>
  >;
  /** BOM submit handler. */
  readonly onSaveBomLine: () => void;
  /** Stocktake history modal open state. */
  readonly historyModalOpen: boolean;
  /** Stocktake history modal open setter. */
  readonly setHistoryModalOpen: (open: boolean) => void;
  /** Branch stocktake history records. */
  readonly branchStocktakeHistory: readonly StocktakeRecord[];
}

/** Renders Supplier, BOM, and Stocktake History modals. */
export function InventoryCatalogDialogs(
  p: InventoryCatalogDialogsProps,
): React.JSX.Element {
  const {
    clearFieldError,
    supModalOpen,
    setSupModalOpen,
    supName,
    setSupName,
    supContract,
    setSupContract,
    supPhone,
    setSupPhone,
    supCategory,
    setSupCategory,
    supErrors,
    setSupErrors,
    onCreateSupplier,
    bomModalOpen,
    setBomModalOpen,
    bomDish,
    bomIngId,
    setBomIngId,
    bomEditingExisting,
    selectedBomIngredient,
    bomIngredientPool,
    bomQty,
    setBomQty,
    bomErrors,
    setBomErrors,
    onSaveBomLine,
    historyModalOpen,
    setHistoryModalOpen,
    branchStocktakeHistory,
  } = p;
  const [expandedStocktakeId, setExpandedStocktakeId] = useState<string | null>(
    null,
  );
  return (
    <>
      <CenteredFormDialog
        open={supModalOpen}
        onOpenChange={setSupModalOpen}
        title="Thêm nhà cung cấp đã ký kết"
        description="Lưu thông tin pháp nhân & hợp đồng nhà cung cấp để đặt hàng định kỳ."
        footer={
          <>
            <Button variant="outline" onClick={() => setSupModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={onCreateSupplier}>Lưu nhà cung cấp</Button>
          </>
        }
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="sup-name">Tên nhà cung cấp</Label>
            <Input
              id="sup-name"
              placeholder="Nhập tên nhà cung cấp..."
              aria-invalid={supErrors.has("name")}
              value={supName}
              onChange={(e) => {
                setSupName(e.target.value);
                clearFieldError(setSupErrors, "name");
              }}
            />
            <FormFieldError message={supErrors.get("name")} />
          </Stack>
          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="sup-contract">Mã hợp đồng ký kết</Label>
              <Input
                id="sup-contract"
                placeholder="Nhập mã hợp đồng..."
                aria-invalid={supErrors.has("contract")}
                value={supContract}
                onChange={(e) => {
                  setSupContract(e.target.value);
                  clearFieldError(setSupErrors, "contract");
                }}
              />
              <FormFieldError message={supErrors.get("contract")} />
            </Stack>
            <Stack gap="xs">
              <Label htmlFor="sup-phone">Số điện thoại liên hệ</Label>
              <Input
                id="sup-phone"
                placeholder="Nhập số điện thoại..."
                aria-invalid={supErrors.has("phone")}
                value={supPhone}
                onChange={(e) => {
                  setSupPhone(e.target.value);
                  clearFieldError(setSupErrors, "phone");
                }}
              />
              <FormFieldError message={supErrors.get("phone")} />
            </Stack>
          </FormTwoColGrid>
          <Stack gap="xs">
            <Label htmlFor="sup-cat">Nhóm hàng cung ứng</Label>
            <Input
              id="sup-cat"
              placeholder="Nhập nhóm hàng cung ứng..."
              aria-invalid={supErrors.has("category")}
              value={supCategory}
              onChange={(e) => {
                setSupCategory(e.target.value);
                clearFieldError(setSupErrors, "category");
              }}
            />
            <FormFieldError message={supErrors.get("category")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={bomModalOpen}
        onOpenChange={setBomModalOpen}
        title={`Cập nhật BOM: ${bomDish?.name ?? ""}`}
        description="Chọn nguyên liệu & tự nhập định lượng tiêu hao chuẩn cho 1 phần bán."
        footer={
          <>
            <Button variant="outline" onClick={() => setBomModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={onSaveBomLine}>Lưu định mức</Button>
          </>
        }
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label>Chọn nguyên liệu</Label>
            <FullWidthSelectBox>
              <Select
                value={bomIngId}
                disabled={bomEditingExisting}
                onValueChange={(val) => {
                  if (val !== null) {
                    setBomIngId(val);
                    clearFieldError(setBomErrors, "ingId");
                  }
                }}
              >
                <SelectTrigger aria-invalid={bomErrors.has("ingId")}>
                  <SelectValue>
                    {selectedBomIngredient
                      ? `${selectedBomIngredient.name} (${selectedBomIngredient.unit})`
                      : "Chọn nguyên liệu..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {bomIngredientPool.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
            <FormFieldError message={bomErrors.get("ingId")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="bom-qty">
              Định lượng cho 1 phần{" "}
              {selectedBomIngredient ? `(${selectedBomIngredient.unit})` : ""}
            </Label>
            <Input
              id="bom-qty"
              type="number"
              step="0.05"
              min="0"
              placeholder="Nhập định lượng..."
              aria-invalid={bomErrors.has("qty")}
              value={bomQty}
              onChange={(e) => {
                setBomQty(e.target.value);
                clearFieldError(setBomErrors, "qty");
              }}
            />
            <FormFieldError message={bomErrors.get("qty")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        size="xl"
        title="Lịch sử Báo cáo kiểm kê"
        description="Toàn bộ biên bản đối soát tồn kho cuối ngày đã lưu."
        footer={
          <Button onClick={() => setHistoryModalOpen(false)}>Đóng</Button>
        }
      >
        {branchStocktakeHistory.length === 0 ? (
          <EmptyState
            icon={<CheckSquare />}
            title="Chưa có biên bản kiểm kê nào"
            description={
              "Nhấn Chốt kiểm kê cuối ngày sau khi đóng hết bàn " +
              "để lưu báo cáo."
            }
          />
        ) : (
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã biên bản</TableHead>
                  <TableHead>Thời gian chốt</TableHead>
                  <TableHead>
                    <CenteredCell>SL kiểm kê</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>Lệch</CenteredCell>
                  </TableHead>
                  <TableHead>Tóm tắt đối soát</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branchStocktakeHistory.map((rec) => {
                  const isExpanded = expandedStocktakeId === rec.id;
                  const countLines = rec.counts ?? [];
                  return (
                    <Fragment key={rec.id}>
                      <TableRow>
                        <TableCell>
                          <RefCodeText>
                            KK-{rec.id.slice(0, 8).toUpperCase()}
                          </RefCodeText>
                        </TableCell>
                        <TableCell>{formatDateTimeVn(rec.closedAt)}</TableCell>
                        <TableCell>
                          <CenteredCell>
                            <MetricValue>{rec.totalItems} mục</MetricValue>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            <Badge
                              variant={
                                rec.discrepancyCount > 0
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {rec.discrepancyCount > 0
                                ? `${rec.discrepancyCount} lệch`
                                : "Khớp 100%"}
                            </Badge>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <Stack gap="xs">
                            <span className="text-destructive">
                              <MetricValue>
                                Thất thoát: {formatVnd(rec.shrinkageValue ?? 0)}
                              </MetricValue>
                            </span>
                            <MutedText>
                              {rec.summary.replace(
                                /\s*\(Pull-on-Demand\)/gi,
                                "",
                              )}
                            </MutedText>
                            <div>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setExpandedStocktakeId(
                                    isExpanded ? null : rec.id,
                                  )
                                }
                              >
                                {isExpanded ? (
                                  <>
                                    <ChevronUp className="mr-1 size-4" />
                                    Ẩn chi tiết ({countLines.length})
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="mr-1 size-4" />
                                    Chi tiết NVL &amp; NCC ({countLines.length})
                                  </>
                                )}
                              </Button>
                            </div>
                          </Stack>
                        </TableCell>
                      </TableRow>
                      {isExpanded ? (
                        <TableRow>
                          <TableCell colSpan={5}>
                            {countLines.length === 0 ? (
                              <MutedText>
                                Biên bản chưa lưu chi tiết từng nguyên liệu.
                              </MutedText>
                            ) : (
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>SKU nhà hàng</TableHead>
                                    <TableHead>Nguyên liệu</TableHead>
                                    <TableHead>NCC &amp; SKU NCC</TableHead>
                                    <TableHead>Sổ sách</TableHead>
                                    <TableHead>Thực đếm</TableHead>
                                    <TableHead>Thất thoát (VND)</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {countLines.map((line) => (
                                    <TableRow key={line.ingredientId}>
                                      <TableCell className="font-mono text-xs">
                                        {line.ingredientSku || "—"}
                                      </TableCell>
                                      <TableCell>
                                        {line.ingredientName ||
                                          line.ingredientId}{" "}
                                        {line.unit ? `(${line.unit})` : ""}
                                      </TableCell>
                                      <TableCell>
                                        {line.suppliers.length === 0 ? (
                                          <MutedText>Chưa gán NCC</MutedText>
                                        ) : (
                                          <div className="flex flex-wrap gap-1">
                                            {line.suppliers.map((sup) => (
                                              <Badge
                                                key={`${sup.supplierId}-${sup.supplierSku}`}
                                                variant="outline"
                                                className="text-xs"
                                              >
                                                {sup.supplierName} (
                                                {sup.supplierSku})
                                              </Badge>
                                            ))}
                                          </div>
                                        )}
                                      </TableCell>
                                      <TableCell>
                                        {line.bookQuantity}
                                      </TableCell>
                                      <TableCell>
                                        {line.countedQuantity}
                                      </TableCell>
                                      <TableCell>
                                        <span
                                          className={
                                            line.lossValue > 0
                                              ? "text-destructive"
                                              : undefined
                                          }
                                        >
                                          <MetricValue>
                                            {formatVnd(line.lossValue)}
                                          </MetricValue>
                                        </span>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </LargeTableBox>
        )}
      </CenteredFormDialog>
    </>
  );
}
