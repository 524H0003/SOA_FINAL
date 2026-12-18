import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { TabsContent } from "@/components/ui/tabs";
import {
  CenteredCell,
  CenteredFormDialog,
  EmptyState,
  FormFieldError,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  PaginationBar,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { Ingredient, WasteDisposalRecord } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateTimeVn } from "./inventoryHelpers";
import { ShrinkageMeterCard } from "./sub/ShrinkageMeterCard";

/** Props accepted by the Waste & Disposal tracking tab inside Inventory. */
export interface InventoryWasteSectionProps {
  /** Active branch UUID for displaying the monthly shrinkage meter. */
  readonly activeBranchId?: string;
  /** Active branch ingredients eligible for waste disposal logging. */
  readonly branchIngredients: readonly Ingredient[];
  /** Chronological waste & spoilage disposal logs for the active branch. */
  readonly wasteRecords: readonly WasteDisposalRecord[];
  /** Submits a new physical waste disposal record & deducts stock. */
  readonly onRecordWaste: (payload: {
    /** Disposing ingredient identifier. */
    readonly ingredientId: string;
    /** Disposing quantity (> 0). */
    readonly quantity: number;
    /** Categorized reason label. */
    readonly reasonCategory: string;
    /** Mandatory explanatory detail for HTTT/Admin audit. */
    readonly reasonDetail: string;
  }) => Promise<boolean>;
}

const WASTE_REASONS: readonly string[] = [
  "Làm rớt / Đổ vỡ",
  "Quá hạn sử dụng",
  "Hư hỏng bảo quản",
  "Khách trả món / Lỗi chế biến",
  "Lý do khác",
];

const WASTE_PER_PAGE = 7;

/**
 * Warehouse Waste & Spoilage Disposal tab:
 *
 * - Managers log spoiled/dropped/expired stock with mandatory audit reasons
 * - Stock is deducted immediately and logged chronologically for HTTT review
 */
export function InventoryWasteSection({
  activeBranchId = "",
  branchIngredients,
  wasteRecords,
  onRecordWaste,
}: InventoryWasteSectionProps): React.JSX.Element {
  const [page, setPage] = useState<number>(1);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [ingId, setIngId] = useState<string>("");
  const [qtyInput, setQtyInput] = useState<string>("");
  const [reasonCategory, setReasonCategory] = useState<string>(
    WASTE_REASONS[0] ?? "Làm rớt / Đổ vỡ",
  );
  const [reasonDetail, setReasonDetail] = useState<string>("");
  const [errors, setErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const selectedIng = branchIngredients.find((i) => i.id === ingId);
  const totalPages = Math.max(
    1,
    Math.ceil(wasteRecords.length / WASTE_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const pagedRecords = wasteRecords.slice(
    (safePage - 1) * WASTE_PER_PAGE,
    safePage * WASTE_PER_PAGE,
  );

  /** Opens disposal modal initialized with the first branch ingredient. */
  function openCreateModal(): void {
    setIngId(branchIngredients[0]?.id ?? "");
    setQtyInput("");
    setReasonCategory(WASTE_REASONS[0] ?? "Làm rớt / Đổ vỡ");
    setReasonDetail("");
    setErrors(new Map<string, string>());
    setModalOpen(true);
  }

  /** Validates fields and persists the physical waste deduction. */
  async function handleConfirmWaste(): Promise<void> {
    const nextErrors = new Map<string, string>();
    if (!ingId) {
      nextErrors.set("ingId", "Vui lòng chọn nguyên liệu cần xuất hủy.");
    }
    const qtyNum = Number(qtyInput);
    if (qtyInput.trim().length === 0 || Number.isNaN(qtyNum) || qtyNum <= 0) {
      nextErrors.set("qty", "Số lượng hủy phải lớn hơn 0.");
    } else if (selectedIng && qtyNum > selectedIng.physical) {
      nextErrors.set(
        "qty",
        `Số lượng hủy vượt quá tồn kho hiện tại (${selectedIng.physical} ` +
          `${selectedIng.unit}).`,
      );
    }
    if (reasonDetail.trim().length === 0) {
      nextErrors.set("detail", "Vui lòng nhập chi tiết lý do hủy để đối soát.");
    }
    if (nextErrors.size > 0) {
      setErrors(nextErrors);
      return;
    }
    const ok = await onRecordWaste({
      ingredientId: ingId,
      quantity: qtyNum,
      reasonCategory,
      reasonDetail: reasonDetail.trim(),
    });
    if (ok) {
      setModalOpen(false);
    }
  }

  const totalWasteVnd = wasteRecords.reduce(
    (sum, rec) => sum + (rec.lossValue ?? 0),
    0,
  );

  return (
    <>
      <TabsContent value="waste">
        <Stack gap="md">
          {activeBranchId ? (
            <ShrinkageMeterCard
              branchId={activeBranchId}
              refreshTrigger={wasteRecords.length}
            />
          ) : null}

          <Card>
            <CardHeader>
              <InlineRow justify="between">
                <Stack gap="xs">
                  <CardTitle>Lịch sử Xuất hủy &amp; Hao hụt</CardTitle>
                </Stack>
                <InlineRow gap="sm">
                  <Badge variant="destructive">
                    Tổng tiền xuất hủy: {formatVnd(totalWasteVnd)}
                  </Badge>
                  <Button onClick={openCreateModal}>
                    <Plus />
                    Lập phiếu hủy hàng
                  </Button>
                </InlineRow>
              </InlineRow>
            </CardHeader>

            <CardContent>
              <Stack gap="md">
                {wasteRecords.length === 0 ? (
                  <EmptyState
                    icon={<Trash2 />}
                    title="Chưa có phiếu xuất hủy nào"
                    description={
                      "Khi phát sinh hàng hỏng, rơi vỡ hoặc quá hạn cần tiêu hủy, " +
                      "Quản lý lập phiếu tại đây để trừ tồn kho chính xác."
                    }
                  />
                ) : (
                  <LargeTableBox>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Thời gian</TableHead>
                          <TableHead>Nguyên liệu / Hàng hóa</TableHead>
                          <TableHead>
                            <CenteredCell>Số lượng hủy</CenteredCell>
                          </TableHead>
                          <TableHead>
                            <CenteredCell>Giá trị thất thoát (VND)</CenteredCell>
                          </TableHead>
                          <TableHead>Nhóm lý do</TableHead>
                          <TableHead>Chi tiết lý do</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedRecords.map((rec) => (
                          <TableRow key={rec.id}>
                            <TableCell>
                              {formatDateTimeVn(rec.createdAt)}
                            </TableCell>
                            <TableCell>
                              <strong>{rec.ingredientName}</strong>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <MetricValue>
                                  -{rec.quantity} {rec.unit}
                                </MetricValue>
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <span className="text-destructive">
                                  <MetricValue>
                                    {formatVnd(rec.lossValue ?? 0)}
                                  </MetricValue>
                                </span>
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {rec.reasonCategory}
                              </Badge>
                            </TableCell>
                            <TableCell>{rec.reasonDetail}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </LargeTableBox>
                )}

                <PaginationBar
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </TabsContent>

      <CenteredFormDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        size="lg"
        title="Lập phiếu Xuất hủy / Hao hụt kho"
        description={
          "Số lượng hủy sẽ trừ trực tiếp vào tồn kho thực tế và lưu lại cho HTTT."
        }
        footer={<Button onClick={handleConfirmWaste}>Xác nhận xuất hủy</Button>}
      >
        <Stack gap="md">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <Stack gap="xs">
                <Label htmlFor="waste-ing">Nguyên liệu / Hàng hóa</Label>
                <FullWidthSelectBox>
                  <Select
                    value={ingId}
                    onValueChange={(v) => {
                      if (v) {
                        setIngId(v);
                        setErrors((prev) => {
                          const next = new Map(prev);
                          next.delete("ingId");
                          return next;
                        });
                      }
                    }}
                  >
                    <SelectTrigger
                      id="waste-ing"
                      aria-invalid={errors.has("ingId")}
                    >
                      <SelectValue>
                        {selectedIng?.name ?? "Chọn nguyên liệu..."}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {branchIngredients.map((ing) => (
                        <SelectItem key={ing.id} value={ing.id}>
                          {ing.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FullWidthSelectBox>
                <FormFieldError message={errors.get("ingId")} />
              </Stack>
            </div>

            <div className="sm:col-span-3">
              <Stack gap="xs">
                <Label htmlFor="waste-stock">Tồn hiện tại</Label>
                <Input
                  id="waste-stock"
                  readOnly
                  tabIndex={-1}
                  className={
                    "bg-stone-100 font-semibold text-stone-900 " +
                    "cursor-default focus-visible:ring-0"
                  }
                  value={
                    selectedIng
                      ? `${selectedIng.physical} ${selectedIng.unit}`
                      : "—"
                  }
                />
              </Stack>
            </div>

            <div className="sm:col-span-3">
              <Stack gap="xs">
                <Label htmlFor="waste-qty">
                  Số lượng hủy ({selectedIng?.unit ?? "đơn vị"})
                </Label>
                <Input
                  id="waste-qty"
                  type="number"
                  step="0.01"
                  min="0.01"
                  aria-invalid={errors.has("qty")}
                  placeholder="Nhập SL..."
                  value={qtyInput}
                  onChange={(e) => {
                    setQtyInput(e.target.value);
                    setErrors((prev) => {
                      const next = new Map(prev);
                      next.delete("qty");
                      return next;
                    });
                  }}
                />
                <FormFieldError message={errors.get("qty")} />
              </Stack>
            </div>
          </div>

          <Stack gap="xs">
            <Label htmlFor="waste-reason-cat">Nhóm lý do hủy</Label>
            <FullWidthSelectBox>
              <Select
                value={reasonCategory}
                onValueChange={(v) => {
                  if (v) {
                    setReasonCategory(v);
                  }
                }}
              >
                <SelectTrigger id="waste-reason-cat">
                  <SelectValue>{reasonCategory}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {WASTE_REASONS.map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {reason}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
          </Stack>

          <Stack gap="xs">
            <Label htmlFor="waste-detail">
              Chi tiết lý do hủy (bắt buộc để HTTT đối soát)
            </Label>
            <Input
              id="waste-detail"
              aria-invalid={errors.has("detail")}
              placeholder="VD: Nhân viên làm rớt khay bạch tuộc sơ chế trong ca tối..."
              value={reasonDetail}
              onChange={(e) => {
                setReasonDetail(e.target.value);
                setErrors((prev) => {
                  const next = new Map(prev);
                  next.delete("detail");
                  return next;
                });
              }}
            />
            <FormFieldError message={errors.get("detail")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>
    </>
  );
}
