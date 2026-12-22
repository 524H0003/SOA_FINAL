import { Edit3, History, Tags } from "lucide-react";
import { useMemo, useState } from "react";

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
  LargeTableBox,
  PaginationBar,
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { buildEffectiveIngredientCostMap } from "@/src/components/reports/reportMatrixHelpers";
import type {
  Ingredient,
  IngredientPriceLog,
  PurchaseOrder,
} from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

import { formatDateTimeVn } from "./inventoryHelpers";

const PRICE_PAGE_SIZE = 8;

/** Payload for updating a single ingredient's standard cost. */
export interface UpdateIngredientPricePayload {
  /** Target ingredient id. */
  readonly ingredientId: string;
  /** Previous unit cost in VND. */
  readonly oldUnitCost: number;
  /** New unit cost in VND. */
  readonly newUnitCost: number;
  /** Reason for the adjustment. */
  readonly reason: string;
}

/** Props for the Ingredient Standard Price Governance section. */
export interface InventoryIngredientPriceSectionProps {
  /** Active branch ingredients. */
  readonly branchIngredients: readonly Ingredient[];
  /** Purchase orders used to resolve latest PO prices. */
  readonly purchaseOrders: readonly PurchaseOrder[];
  /** Price adjustment history logs for the active branch. */
  readonly priceLogs: readonly IngredientPriceLog[];
  /** True when signed-in user is HTTT / Admin allowed to adjust prices. */
  readonly canEditPrice: boolean;
  /** Callback to persist a price adjustment. */
  readonly onUpdatePrice: (
    payload: UpdateIngredientPricePayload,
  ) => Promise<boolean>;
}

/**
 * Ingredient Standard Cost Governance tab:
 *
 * - Branch Managers inspect current NVL prices and HTTT price change logs.
 * - HTTT/Admin can adjust standard NVL unit costs with mandatory reasons.
 */
export function InventoryIngredientPriceSection({
  branchIngredients,
  purchaseOrders,
  priceLogs,
  canEditPrice,
  onUpdatePrice,
}: InventoryIngredientPriceSectionProps): React.JSX.Element {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [pricePage, setPricePage] = useState<number>(1);

  const [editTarget, setEditTarget] = useState<Ingredient | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Ingredient | null>(null);
  const [newCostInput, setNewCostInput] = useState<string>("");
  const [reasonInput, setReasonInput] = useState<string>("");
  const [errors, setErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const costMap = useMemo(
    () => buildEffectiveIngredientCostMap(branchIngredients, purchaseOrders),
    [branchIngredients, purchaseOrders],
  );

  const categories = useMemo(
    () =>
      Array.from(new Set(branchIngredients.map((i) => i.category ?? "Khác"))),
    [branchIngredients],
  );

  const filteredIngredients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchIngredients.filter((ing) => {
      const cat = ing.category ?? "Khác";
      if (categoryFilter !== "ALL" && cat !== categoryFilter) {
        return false;
      }
      if (q.length > 0 && !ing.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [branchIngredients, categoryFilter, searchQuery]);

  const totalPricePages = Math.max(
    1,
    Math.ceil(filteredIngredients.length / PRICE_PAGE_SIZE),
  );
  const safePricePage = Math.min(pricePage, totalPricePages);
  const pagedIngredients = filteredIngredients.slice(
    (safePricePage - 1) * PRICE_PAGE_SIZE,
    safePricePage * PRICE_PAGE_SIZE,
  );

  /** Opens HTTT price adjustment dialog for the selected ingredient. */
  function openEditDialog(ing: Ingredient): void {
    const currentCost = costMap.get(ing.id) ?? 0;
    setEditTarget(ing);
    setNewCostInput(String(currentCost));
    setReasonInput("");
    setErrors(new Map<string, string>());
  }

  /** Validates and submits standard unit cost change. */
  async function handleConfirmPrice(): Promise<void> {
    if (!editTarget) return;
    const oldCost = costMap.get(editTarget.id) ?? 0;
    const parsed = Number(newCostInput);
    const nextErr = new Map<string, string>();
    if (
      newCostInput.trim().length === 0 ||
      Number.isNaN(parsed) ||
      parsed <= 0
    ) {
      nextErr.set("cost", "Vui lòng nhập đơn giá hợp lệ (> 0).");
    }
    if (reasonInput.trim().length < 3) {
      nextErr.set("reason", "Vui lòng nhập lý do điều chỉnh giá.");
    }
    if (nextErr.size > 0) {
      setErrors(nextErr);
      return;
    }
    const ok = await onUpdatePrice({
      ingredientId: editTarget.id,
      oldUnitCost: oldCost,
      newUnitCost: parsed,
      reason: reasonInput.trim(),
    });
    if (ok) {
      setEditTarget(null);
    }
  }

  const latestLogByIng = useMemo(() => {
    const map = new Map<string, IngredientPriceLog>();
    for (const log of priceLogs) {
      if (!map.has(log.ingredientId)) {
        map.set(log.ingredientId, log);
      }
    }
    return map;
  }, [priceLogs]);

  return (
    <TabsContent value="prices">
      <Stack gap="lg">
        <Card>
          <CardHeader>
            <CardTitle>Bảng giá vốn Nguyên vật liệu (NVL)</CardTitle>
          </CardHeader>
          <CardContent>
            <Stack gap="md">
              <div className="flex flex-wrap items-center justify-end gap-3">
                <SearchField
                  value={searchQuery}
                  onChange={(v) => {
                    setSearchQuery(v);
                    setPricePage(1);
                  }}
                  placeholder="Nhập tên nguyên liệu rồi bấm Tìm kiếm..."
                />
                <div className="w-full sm:w-56">
                  <Select
                    value={categoryFilter}
                    onValueChange={(v) => {
                      if (v) {
                        setCategoryFilter(v);
                        setPricePage(1);
                      }
                    }}
                  >
                    <SelectTrigger className="h-11 w-full">
                      <SelectValue>
                        {categoryFilter === "ALL"
                          ? "Tất cả nhóm NVL"
                          : categoryFilter}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">Tất cả nhóm NVL</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {pagedIngredients.length === 0 ? (
                <EmptyState
                  icon={<Tags />}
                  title="Không có nguyên liệu khớp bộ lọc"
                  description="Thử chọn nhóm NVL khác hoặc xóa từ khóa tìm kiếm."
                />
              ) : (
                <LargeTableBox>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nguyên liệu</TableHead>
                        <TableHead>Nhóm hàng</TableHead>
                        <TableHead>
                          <CenteredCell>ĐVT</CenteredCell>
                        </TableHead>
                        <TableHead>
                          <CenteredCell>Đơn giá chuẩn</CenteredCell>
                        </TableHead>
                        <TableHead>Cập nhật gần nhất</TableHead>
                        <TableHead>
                          <CenteredCell>Thao tác</CenteredCell>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pagedIngredients.map((ing) => {
                        const unitCost = costMap.get(ing.id) ?? 0;
                        const lastLog = latestLogByIng.get(ing.id);
                        return (
                          <TableRow key={ing.id}>
                            <TableCell>
                              <strong>{ing.name}</strong>
                            </TableCell>
                            <TableCell>{ing.category ?? "Khác"}</TableCell>
                            <TableCell>
                              <CenteredCell>{ing.unit}</CenteredCell>
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <strong>{formatVnd(unitCost)}</strong>
                              </CenteredCell>
                            </TableCell>
                            <TableCell>
                              {lastLog
                                ? formatDateTimeVn(lastLog.updatedAt)
                                : "Theo giá nhập NCC"}
                            </TableCell>
                            <TableCell>
                              <CenteredCell>
                                <div className="flex items-center justify-center gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setHistoryTarget(ing)}
                                  >
                                    <History />
                                    Lịch sử giá
                                  </Button>
                                  {canEditPrice ? (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openEditDialog(ing)}
                                    >
                                      <Edit3 />
                                      Điều chỉnh giá
                                    </Button>
                                  ) : null}
                                </div>
                              </CenteredCell>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </LargeTableBox>
              )}

              <PaginationBar
                currentPage={safePricePage}
                totalPages={totalPricePages}
                onPageChange={setPricePage}
              />
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <CenteredFormDialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        title="Điều chỉnh đơn giá chuẩn NVL"
        description={
          "Giá mới sẽ lưu lịch sử cho Quản lý kiểm soát và tự động cập nhật " +
          "tính Cost món ăn."
        }
        footer={<Button onClick={handleConfirmPrice}>Lưu đơn giá mới</Button>}
      >
        <Stack gap="md">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Stack gap="xs">
              <Label>Nguyên liệu</Label>
              <Input
                readOnly
                tabIndex={-1}
                className={
                  "bg-stone-100 font-semibold text-stone-900 " +
                  "cursor-default focus-visible:ring-0"
                }
                value={editTarget?.name ?? ""}
              />
            </Stack>
            <Stack gap="xs">
              <Label>Đơn giá hiện tại ({editTarget?.unit ?? ""})</Label>
              <Input
                readOnly
                tabIndex={-1}
                className={
                  "bg-stone-100 font-semibold text-stone-900 " +
                  "cursor-default focus-visible:ring-0"
                }
                value={
                  editTarget ? formatVnd(costMap.get(editTarget.id) ?? 0) : ""
                }
              />
            </Stack>
          </div>

          <Stack gap="xs">
            <Label htmlFor="price-new">
              Đơn giá mới (VND / {editTarget?.unit ?? "đơn vị"})
            </Label>
            <Input
              id="price-new"
              type="number"
              min="1000"
              step="1000"
              aria-invalid={errors.has("cost")}
              placeholder="Nhập đơn giá mới..."
              value={newCostInput}
              onChange={(e) => {
                setNewCostInput(e.target.value);
                setErrors((prev) => {
                  const next = new Map(prev);
                  next.delete("cost");
                  return next;
                });
              }}
            />
            <FormFieldError message={errors.get("cost")} />
          </Stack>

          <Stack gap="xs">
            <Label htmlFor="price-reason">Lý do điều chỉnh</Label>
            <Input
              id="price-reason"
              aria-invalid={errors.has("reason")}
              placeholder="VD: Nhà cung cấp tăng giá thịt bò đầu tháng..."
              value={reasonInput}
              onChange={(e) => {
                setReasonInput(e.target.value);
                setErrors((prev) => {
                  const next = new Map(prev);
                  next.delete("reason");
                  return next;
                });
              }}
            />
            <FormFieldError message={errors.get("reason")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={historyTarget !== null}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
        title={`Lịch sử giá · ${historyTarget?.name ?? ""}`}
        description="Nhật ký các lần điều chỉnh đơn giá chuẩn NVL."
        footer={
          <Button variant="outline" onClick={() => setHistoryTarget(null)}>
            Đóng
          </Button>
        }
      >
        {(() => {
          const logs = historyTarget
            ? priceLogs.filter((l) => l.ingredientId === historyTarget.id)
            : [];
          if (logs.length === 0) {
            return (
              <EmptyState
                icon={<History />}
                title="Chưa có lịch sử điều chỉnh giá"
                description="Nguyên liệu này đang áp dụng giá mặc định ban đầu."
              />
            );
          }
          return (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thời điểm</TableHead>
                    <TableHead>Giá cũ → Giá mới</TableHead>
                    <TableHead>Người cập nhật</TableHead>
                    <TableHead>Lý do</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>{formatDateTimeVn(log.updatedAt)}</TableCell>
                      <TableCell>
                        {formatVnd(log.oldUnitCost)} →{" "}
                        <strong>{formatVnd(log.newUnitCost)}</strong>
                      </TableCell>
                      <TableCell>
                        {/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(log.updatedBy)
                          ? "Quản trị HTTT (IT Admin)"
                          : log.updatedBy || "Quản trị HTTT"}
                      </TableCell>
                      <TableCell>{log.reason || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LargeTableBox>
          );
        })()}
      </CenteredFormDialog>
    </TabsContent>
  );
}
