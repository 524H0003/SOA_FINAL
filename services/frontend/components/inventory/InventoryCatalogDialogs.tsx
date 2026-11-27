import {
  ArrowLeft,
  CheckSquare,
  Save,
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
  DatePickerField,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  RefCodeText,
  Stack,
} from "@/components/layout/LayoutPrimitives";


import {
  type Ingredient,
} from "@/src/types/restaurant";

import type { MenuItem, StocktakeRecord } from "@/src/types/restaurant";
import {
  INGREDIENT_CATEGORIES,
  STANDARD_UNITS,
  formatDateTimeVn,
} from "./inventoryHelpers";

/** Props for the full-screen Create Ingredient view. */
export interface InventoryIngredientCreateViewProps {
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Clears a field error from a Map state setter. */
  readonly clearFieldError: (
    setter: React.Dispatch<React.SetStateAction<Map<string, string>>>,
    key: string,
  ) => void;
  /** Ingredient name value. */
  readonly newIngName: string;
  /** Ingredient name setter. */
  readonly setNewIngName: (v: string) => void;
  /** Ingredient category value. */
  readonly newIngCategory: string;
  /** Ingredient category setter. */
  readonly setNewIngCategory: (v: string) => void;
  /** Ingredient unit. */
  readonly newIngUnit: string;
  /** Ingredient unit setter. */
  readonly setNewIngUnit: (v: string) => void;
  /** Opened shelf-life hours. */
  readonly newIngShelfLifeHours: string;
  /** Opened shelf-life hours setter. */
  readonly setNewIngShelfLifeHours: (v: string) => void;
  /** Ingredient initial qty. */
  readonly newIngQty: string;
  /** Ingredient initial qty setter. */
  readonly setNewIngQty: (v: string) => void;
  /** Ingredient min threshold. */
  readonly newIngMin: string;
  /** Ingredient min threshold setter. */
  readonly setNewIngMin: (v: string) => void;
  /** Primary supplier expiry date (YYYY-MM-DD). */
  readonly newIngPrimaryExpiry: string;
  /** Primary supplier expiry date setter. */
  readonly setNewIngPrimaryExpiry: (v: string) => void;
  /** Ingredient form errors. */
  readonly ingErrors: ReadonlyMap<string, string>;
  /** Ingredient errors setter. */
  readonly setIngErrors: React.Dispatch<React.SetStateAction<Map<string, string>>>;
  /** Cancel / back handler. */
  readonly onCancel: () => void;
  /** Ingredient submit handler. */
  readonly onCreateIngredient: () => void;
}

/** Full-screen F&B workspace for registering a new inventory ingredient. */
export function InventoryIngredientCreateView(
  p: InventoryIngredientCreateViewProps,
): React.JSX.Element {
  const {
    activeBranchName,
    clearFieldError,
    newIngName,
    setNewIngName,
    newIngCategory,
    setNewIngCategory,
    newIngUnit,
    setNewIngUnit,
    newIngShelfLifeHours,
    setNewIngShelfLifeHours,
    newIngQty,
    setNewIngQty,
    newIngMin,
    setNewIngMin,
    newIngPrimaryExpiry,
    setNewIngPrimaryExpiry,
    ingErrors,
    setIngErrors,
    onCancel,
    onCreateIngredient,
  } = p;

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onCancel}>
          <ArrowLeft />
          Quay lại kho hàng
        </Button>
        <Button onClick={onCreateIngredient}>
          <Save />
          Lưu nguyên liệu
        </Button>
      </InlineRow>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Card className="h-full p-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Thông tin định danh &amp; Bảo quản
            </CardTitle>
            <CardDescription>
              Thuộc {activeBranchName || "chi nhánh hiện tại"}. Khai báo thông
              số chuẩn để liên kết với định lượng BOM và Kiểm soát Date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack gap="lg">
              <Stack gap="xs">
                <Label htmlFor="ing-name">Tên nguyên liệu</Label>
                <Input
                  id="ing-name"
                  className="h-11"
                  placeholder="Nhập tên nguyên liệu (VD: Ba chỉ bò Mỹ)..."
                  aria-invalid={ingErrors.has("name")}
                  value={newIngName}
                  onChange={(e) => {
                    setNewIngName(e.target.value);
                    clearFieldError(setIngErrors, "name");
                  }}
                />
                <FormFieldError message={ingErrors.get("name")} />
              </Stack>

              <FormTwoColGrid>
                <Stack gap="xs">
                  <Label htmlFor="ing-cat">Nhóm nguyên liệu</Label>
                  <FullWidthSelectBox>
                    <Select
                      value={newIngCategory}
                      onValueChange={(val) => {
                        if (val !== null) {
                          setNewIngCategory(val);
                          clearFieldError(setIngErrors, "category");
                        }
                      }}
                    >
                      <SelectTrigger
                        id="ing-cat"
                        className="h-11"
                        aria-invalid={ingErrors.has("category")}
                      >
                        <SelectValue>
                          {newIngCategory || "Chọn nhóm hàng..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {INGREDIENT_CATEGORIES.map((catOpt) => (
                          <SelectItem key={catOpt} value={catOpt}>
                            {catOpt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FullWidthSelectBox>
                  <FormFieldError message={ingErrors.get("category")} />
                </Stack>

                <Stack gap="xs">
                  <Label htmlFor="ing-unit">Đơn vị tính chuẩn</Label>
                  <FullWidthSelectBox>
                    <Select
                      value={newIngUnit}
                      onValueChange={(val) => {
                        if (val !== null) {
                          setNewIngUnit(val);
                          clearFieldError(setIngErrors, "unit");
                        }
                      }}
                    >
                      <SelectTrigger
                        id="ing-unit"
                        className="h-11"
                        aria-invalid={ingErrors.has("unit")}
                      >
                        <SelectValue>
                          {newIngUnit || "Chọn đơn vị tính..."}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {STANDARD_UNITS.map((unitOpt) => (
                          <SelectItem key={unitOpt} value={unitOpt}>
                            {unitOpt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FullWidthSelectBox>
                  <FormFieldError message={ingErrors.get("unit")} />
                </Stack>
              </FormTwoColGrid>

              <Stack gap="xs">
                <Label htmlFor="ing-shelf-life">
                  Hạn dùng sau mở bao bì (giờ)
                </Label>
                <Input
                  id="ing-shelf-life"
                  type="number"
                  step="1"
                  min="1"
                  className="h-11"
                  placeholder="Nhập số giờ (VD: 48)..."
                  aria-invalid={ingErrors.has("shelfLife")}
                  value={newIngShelfLifeHours}
                  onChange={(e) => {
                    setNewIngShelfLifeHours(e.target.value);
                    clearFieldError(setIngErrors, "shelfLife");
                  }}
                />
                <FormFieldError message={ingErrors.get("shelfLife")} />
                <p className="text-xs text-muted-foreground">
                  Dùng để tự động tính hạn sử dụng khi bếp khui bao bì trong mục
                  Kiểm soát Date.
                </p>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card className="h-full p-2">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              Tồn kho &amp; Kiểm soát HSD
            </CardTitle>
            <CardDescription>
              Thiết lập tồn đầu kỳ, mức cảnh báo đặt hàng và hạn sử dụng gốc.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack gap="lg">
              <Stack gap="xs">
                <Label htmlFor="ing-qty">
                  Tồn đầu thực tế ({newIngUnit || "đơn vị"})
                </Label>
                <Input
                  id="ing-qty"
                  type="number"
                  step="0.1"
                  min="0"
                  className="h-11"
                  placeholder="Nhập số lượng tồn đầu..."
                  aria-invalid={ingErrors.has("qty")}
                  value={newIngQty}
                  onChange={(e) => {
                    setNewIngQty(e.target.value);
                    clearFieldError(setIngErrors, "qty");
                  }}
                />
                <FormFieldError message={ingErrors.get("qty")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="ing-min">
                  Ngưỡng cảnh báo hết hàng ({newIngUnit || "đơn vị"})
                </Label>
                <Input
                  id="ing-min"
                  type="number"
                  step="0.1"
                  min="0"
                  className="h-11"
                  placeholder="Nhập mức cảnh báo..."
                  aria-invalid={ingErrors.has("min")}
                  value={newIngMin}
                  onChange={(e) => {
                    setNewIngMin(e.target.value);
                    clearFieldError(setIngErrors, "min");
                  }}
                />
                <FormFieldError message={ingErrors.get("min")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="ing-exp">HSD gốc (in trên bao bì NCC)</Label>
                <DatePickerField
                  id="ing-exp"
                  value={newIngPrimaryExpiry}
                  placeholder="Chọn ngày hết hạn NCC..."
                  onChange={(val) => {
                    setNewIngPrimaryExpiry(val);
                    clearFieldError(setIngErrors, "expiry");
                  }}
                />
                <FormFieldError message={ingErrors.get("expiry")} />
                <p className="text-xs text-muted-foreground">
                  Bắt buộc nhập khi tồn đầu lớn hơn 0 để theo dõi lô hàng sắp
                  hết hạn.
                </p>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </div>
    </Stack>
  );
}

/** Props for supplier, BOM, and stocktake history dialogs. */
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
  readonly setSupErrors: React.Dispatch<React.SetStateAction<Map<string, string>>>;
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
  readonly setBomErrors: React.Dispatch<React.SetStateAction<Map<string, string>>>;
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
    activeBranchName,
    clearFieldError,
    supModalOpen, setSupModalOpen, supName, setSupName,
    supContract, setSupContract, supPhone, setSupPhone,
    supCategory, setSupCategory, supErrors, setSupErrors, onCreateSupplier,
    bomModalOpen, setBomModalOpen, bomDish, bomIngId, setBomIngId,
    bomEditingExisting, selectedBomIngredient, bomIngredientPool,
    bomQty, setBomQty, bomErrors, setBomErrors, onSaveBomLine,
    historyModalOpen, setHistoryModalOpen, branchStocktakeHistory,
  } = p;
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
        size="lg"
        title={`Lịch sử Báo cáo kiểm kê — ${activeBranchName}`}
        description={
          "Toàn bộ biên bản đối soát tồn kho cuối ngày đã lưu " +
          "tại chi nhánh này."
        }
        footer={
          <Button onClick={() => setHistoryModalOpen(false)}>Đóng</Button>
        }
      >
        {branchStocktakeHistory.length === 0 ? (
          <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon"><CheckSquare /></EmptyMedia>
              <EmptyTitle>Chưa có biên bản kiểm kê nào tại chi nhánh này</EmptyTitle>
              <EmptyDescription>Nhấn Chốt kiểm kê cuối ngày sau khi đóng hết bàn để lưu báo cáo.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã biên bản</TableHead>
                  <TableHead>Thời gian chốt</TableHead>
                  <TableHead>Người thực hiện</TableHead>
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
                {branchStocktakeHistory.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell>
                      <RefCodeText>{rec.id}</RefCodeText>
                    </TableCell>
                    <TableCell>{formatDateTimeVn(rec.closedAt)}</TableCell>
                    <TableCell>
                      <strong>{rec.closedBy}</strong>
                    </TableCell>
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
                    <TableCell>{rec.summary}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LargeTableBox>
        )}
      </CenteredFormDialog>
    </>
  );
}
