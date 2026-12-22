import { Link2, Plus, Star, Tags } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MutedText,
  RefCodeText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import type { ApiSupplierSku } from "@/src/services/api/inventoryOps";
import { restaurantService } from "@/src/services/restaurantService";
import type { Ingredient, Supplier } from "@/src/types/restaurant";

/** Props for the IT_ADMIN Supplier & SKU governance tab (SoD). */
export interface InventorySupplierSectionProps {
  /** Signed suppliers list. */
  readonly suppliers: readonly Supplier[];
  /** Catalog ingredients available for external SKU mapping. */
  readonly ingredients: readonly Ingredient[];
  /** True when user holds SUPPLIER_MANAGE (IT_ADMIN). */
  readonly canManageSuppliers: boolean;
  /** Opens Add Supplier dialog. */
  readonly onOpenCreateSupplierModal: () => void;
  /** Reloads synchronized state after supplier/SKU mutation. */
  readonly onRefresh: () => void;
}

/** Manages Supplier master data, Primary/Backup config, and Vendor SKU mapping. */
export function InventorySupplierSection({
  suppliers,
  ingredients,
  canManageSuppliers,
  onOpenCreateSupplierModal,
  onRefresh,
}: InventorySupplierSectionProps): React.JSX.Element {
  const [skuTarget, setSkuTarget] = useState<Supplier | null>(null);
  const [skus, setSkus] = useState<readonly ApiSupplierSku[]>([]);
  const [loadingSkus, setLoadingSkus] = useState(false);
  const [skuIngId, setSkuIngId] = useState("");
  const [skuCode, setSkuCode] = useState("");
  const [skuItemName, setSkuItemName] = useState("");

  const [backupTarget, setBackupTarget] = useState<Supplier | null>(null);
  const [selectedBackups, setSelectedBackups] = useState<string[]>([]);

  const supplierNameMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const ingredientNameMap = new Map(ingredients.map((i) => [i.id, i.name]));

  async function handleTogglePrimary(sup: Supplier): Promise<void> {
    const res = await restaurantService.updateSupplier(sup.id, {
      isPrimary: !sup.isPrimary,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  }

  async function handleToggleActive(sup: Supplier): Promise<void> {
    const res = await restaurantService.updateSupplier(sup.id, {
      isActive: !sup.isActive,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  }

  function openBackupDialog(sup: Supplier): void {
    setBackupTarget(sup);
    setSelectedBackups([...(sup.backupSupplierIds ?? [])]);
  }

  async function handleSaveBackups(): Promise<void> {
    if (!backupTarget) {
      return;
    }
    const res = await restaurantService.updateSupplier(backupTarget.id, {
      backupSupplierIds: selectedBackups,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success("Đã cập nhật danh sách nhà cung cấp dự phòng.");
    setBackupTarget(null);
    onRefresh();
  }

  async function openSkuDialog(sup: Supplier): Promise<void> {
    setSkuTarget(sup);
    setSkuIngId(ingredients[0]?.id ?? "");
    setSkuCode("");
    setSkuItemName("");
    setLoadingSkus(true);
    const res = await restaurantService.listSupplierSkus(sup.id);
    setLoadingSkus(false);
    if (!res.ok) {
      toast.error(res.error.message);
      setSkus([]);
      return;
    }
    setSkus(res.data);
  }

  async function handleUpsertSku(): Promise<void> {
    if (!skuTarget) {
      return;
    }
    if (!skuIngId || skuCode.trim().length === 0) {
      toast.error("Vui lòng chọn nguyên liệu và nhập mã SKU nhà cung cấp.");
      return;
    }
    const res = await restaurantService.upsertSupplierSku(skuTarget.id, {
      ingredientId: skuIngId,
      supplierSku: skuCode.trim(),
      supplierItemName: skuItemName.trim() || undefined,
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    setSkuCode("");
    setSkuItemName("");
    const refreshed = await restaurantService.listSupplierSkus(skuTarget.id);
    if (refreshed.ok) {
      setSkus(refreshed.data);
    }
  }

  return (
    <TabsContent value="suppliers">
      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <Stack gap="xs">
              <CardTitle>Quản trị Nhà cung cấp & Ánh xạ SKU (SoD)</CardTitle>
              <CardDescription>
                Quản trị viên hệ thống quản lý hợp đồng, NCC chính/dự phòng và
                ánh xạ mã SKU (tách biệt quyền lập phiếu đặt hàng PO).
              </CardDescription>
            </Stack>
            {canManageSuppliers ? (
              <Button onClick={onOpenCreateSupplierModal}>
                <Plus />
                Thêm nhà cung cấp
              </Button>
            ) : null}
          </InlineRow>
        </CardHeader>
        <CardContent>
          {suppliers.length === 0 ? (
            <EmptyState
              icon={<Tags />}
              title="Chưa có nhà cung cấp nào"
              description="Thêm nhà cung cấp đã ký hợp đồng để gán mã SKU nguyên liệu."
            />
          ) : (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nhà cung cấp</TableHead>
                    <TableHead>
                      <CenteredCell>Mã hợp đồng</CenteredCell>
                    </TableHead>
                    <TableHead>Vai trò & Dự phòng</TableHead>
                    <TableHead>
                      <CenteredCell>Trạng thái</CenteredCell>
                    </TableHead>
                    <TableHead>
                      <CenteredCell>Thao tác</CenteredCell>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.map((sup) => {
                    const backupNames = (sup.backupSupplierIds ?? [])
                      .map((id) => supplierNameMap.get(id))
                      .filter((n): n is string => Boolean(n));
                    return (
                      <TableRow key={sup.id}>
                        <TableCell>
                          <Stack gap="xs">
                            <strong className="max-w-[220px] truncate">
                              {sup.name}
                            </strong>
                            <MutedText>
                              {sup.category} · {sup.phone}
                            </MutedText>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            <RefCodeText>{sup.contractCode}</RefCodeText>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <Stack gap="xs">
                            <InlineRow>
                              {sup.isPrimary ? (
                                <Badge variant="default">
                                  <Star className="mr-1 size-3" />
                                  NCC Chính
                                </Badge>
                              ) : (
                                <Badge variant="outline">NCC Phụ</Badge>
                              )}
                            </InlineRow>
                            {backupNames.length > 0 ? (
                              <MutedText>
                                Dự phòng: {backupNames.join(", ")}
                              </MutedText>
                            ) : null}
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            <Badge
                              variant={
                                sup.isActive ? "secondary" : "destructive"
                              }
                            >
                              {sup.isActive ? "Đang hợp tác" : "Tạm ngưng"}
                            </Badge>
                          </CenteredCell>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            <InlineRow>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void openSkuDialog(sup)}
                              >
                                <Link2 />
                                Mã SKU
                              </Button>
                              {canManageSuppliers ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      void handleTogglePrimary(sup)
                                    }
                                  >
                                    {sup.isPrimary
                                      ? "Bỏ NCC chính"
                                      : "Đặt NCC chính"}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openBackupDialog(sup)}
                                  >
                                    Gán dự phòng
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void handleToggleActive(sup)}
                                  >
                                    {sup.isActive
                                      ? "Ngưng hợp tác"
                                      : "Kích hoạt"}
                                  </Button>
                                </>
                              ) : null}
                            </InlineRow>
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

      <CenteredFormDialog
        open={backupTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setBackupTarget(null);
          }
        }}
        size="md"
        title={`Nhà cung cấp dự phòng — ${backupTarget?.name ?? ""}`}
        description="Chọn tối đa 1 hoặc nhiều NCC dự phòng khi NCC chính thiếu hàng."
        footer={
          <>
            <Button variant="outline" onClick={() => setBackupTarget(null)}>
              Hủy
            </Button>
            <Button onClick={() => void handleSaveBackups()}>Lưu</Button>
          </>
        }
      >
        <Stack gap="sm">
          {suppliers
            .filter((s) => s.id !== backupTarget?.id)
            .map((other) => {
              const checked = selectedBackups.includes(other.id);
              return (
                <label
                  key={other.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border p-3"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(val) => {
                      const nextOn = Boolean(val);
                      setSelectedBackups((prev) =>
                        nextOn
                          ? Array.from(new Set([...prev, other.id]))
                          : prev.filter((id) => id !== other.id),
                      );
                    }}
                  />
                  <span className="font-medium">{other.name}</span>
                  <MutedText>({other.contractCode})</MutedText>
                </label>
              );
            })}
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={skuTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSkuTarget(null);
          }
        }}
        size="lg"
        title={`Ánh xạ mã SKU — ${skuTarget?.name ?? ""}`}
        description="Liên kết mã SKU hàng hóa của nhà cung cấp với nguyên liệu nội bộ."
        footer={
          <Button variant="outline" onClick={() => setSkuTarget(null)}>
            Đóng
          </Button>
        }
      >
        <Stack gap="md">
          {canManageSuppliers ? (
            <Stack gap="sm">
              <FormTwoColGrid>
                <Stack gap="xs">
                  <Label>Nguyên liệu nội bộ</Label>
                  <FullWidthSelectBox>
                    <Select
                      value={skuIngId}
                      onValueChange={(v) => setSkuIngId(v ?? "")}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn nguyên liệu">
                          {ingredients.find((i) => i.id === skuIngId)?.name ??
                            "Chọn nguyên liệu"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {ingredients.map((ing) => (
                          <SelectItem key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FullWidthSelectBox>
                </Stack>
                <Stack gap="xs">
                  <Label htmlFor="sup-sku-code">Mã SKU NCC</Label>
                  <Input
                    id="sup-sku-code"
                    placeholder="VD: SKU-BEEF-US-01"
                    value={skuCode}
                    onChange={(e) => setSkuCode(e.target.value)}
                  />
                </Stack>
              </FormTwoColGrid>
              <FormTwoColGrid>
                <Stack gap="xs">
                  <Label htmlFor="sup-sku-name">
                    Tên mặt hàng theo NCC (tùy chọn)
                  </Label>
                  <Input
                    id="sup-sku-name"
                    placeholder="VD: Thùng 10kg Ba chỉ bò Mỹ"
                    value={skuItemName}
                    onChange={(e) => setSkuItemName(e.target.value)}
                  />
                </Stack>
                <div className="flex items-end">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => void handleUpsertSku()}
                  >
                    <Plus />
                    Lưu ánh xạ SKU
                  </Button>
                </div>
              </FormTwoColGrid>
            </Stack>
          ) : null}

          {loadingSkus ? (
            <MutedText>Đang tải danh sách SKU...</MutedText>
          ) : skus.length === 0 ? (
            <MutedText>Chưa có mã SKU nào được ánh xạ.</MutedText>
          ) : (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã SKU NCC</TableHead>
                    <TableHead>Nguyên liệu nội bộ</TableHead>
                    <TableHead>Tên theo NCC</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {skus.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <RefCodeText>{item.supplier_sku}</RefCodeText>
                      </TableCell>
                      <TableCell>
                        {ingredientNameMap.get(item.ingredient_id) ??
                          item.ingredient_id}
                      </TableCell>
                      <TableCell>{item.supplier_item_name ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LargeTableBox>
          )}
        </Stack>
      </CenteredFormDialog>
    </TabsContent>
  );
}
