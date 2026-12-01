import { Plus, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  CenteredCell,
  CenteredFormDialog,
  FormFieldError,
  InlineRow,
  LargeTableBox,
  PageContainer,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { hasBitPermission } from "@/src/utils/formatters";

/**
 * Restaurant Branch directory page: System Admins register new branches, toggle
 * active/inactive status safely, and delete unused branches.
 */
function BranchesPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const canEditCatalog =
    currentUser.role === "ADMIN" ||
    hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE);

  const [branchModalOpen, setBranchModalOpen] = useState<boolean>(false);
  const [brName, setBrName] = useState<string>("");
  const [brAddr, setBrAddr] = useState<string>("");
  const [brPhone, setBrPhone] = useState<string>("");
  const [branchErrors, setBranchErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Validates inline fields and creates a new restaurant branch. */
  async function handleCreateBranch(): Promise<void> {
    if (brName.trim().length === 0) {
      setBranchErrors(new Map([["name", "Vui lòng nhập tên chi nhánh."]]));
      return;
    }
    if (brPhone.length > 20) {
      setBranchErrors(
        new Map([["phone", "Số điện thoại không được vượt quá 20 ký tự."]]),
      );
      return;
    }
    const res = await restaurantService.addBranch(brName, brAddr, brPhone);
    if (!res.ok) {
      const fieldErrors = new Map<string, string>();
      const formErrors: string[] = [];
      for (const [field, message] of Object.entries(res.fieldErrors ?? {})) {
        if (field === "name" || field === "address" || field === "phone") {
          fieldErrors.set(field, message);
        } else {
          formErrors.push(`${field}: ${message}`);
        }
      }
      if (formErrors.length > 0) {
        fieldErrors.set("form", formErrors.join("; "));
      } else if (fieldErrors.size === 0) {
        fieldErrors.set("form", res.message);
      }
      setBranchErrors(fieldErrors);
      return;
    }
    setBranchModalOpen(false);
    setBrName("");
    setBrAddr("");
    setBrPhone("");
    setBranchErrors(new Map<string, string>());
    refreshState();
  }

  /** Toggles active status for a branch with single-active guard. */
  async function handleToggleActive(branchId: string): Promise<void> {
    const res = await restaurantService.toggleBranchActive(branchId);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    refreshState();
  }

  /** Deletes an unused branch without operational transactions. */
  async function handleDeleteBranch(branchId: string): Promise<void> {
    const res = await restaurantService.deleteBranch(branchId);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    refreshState();
  }

  return (
    <BackofficeLayout
      sectionTitle="Chi nhánh phục vụ"
      requiredBit={PERMISSIONS.MENU_MANAGE}
    >
      <PageContainer>
        <Card>
          <CardHeader>
            <InlineRow justify="between">
              <Stack gap="xs">
                <CardTitle>
                  Hệ thống Chi nhánh
                  {state.branches.length > 0
                    ? ` (${state.branches.length})`
                    : ""}
                </CardTitle>
                <CardDescription>
                  {canEditCatalog
                    ? "Khai báo chi nhánh mới, bật/tắt trạng thái hoặc xóa " +
                      "chi nhánh chưa phát sinh giao dịch."
                    : "Danh sách chi nhánh đang vận hành trong chuỗi nhà hàng."}
                </CardDescription>
              </Stack>
              {canEditCatalog ? (
                <Button onClick={() => setBranchModalOpen(true)}>
                  <Plus />
                  Thêm chi nhánh
                </Button>
              ) : null}
            </InlineRow>
          </CardHeader>
          <CardContent>
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên chi nhánh</TableHead>
                    <TableHead>Địa chỉ</TableHead>
                    <TableHead>
                      <CenteredCell>Số điện thoại</CenteredCell>
                    </TableHead>
                    <TableHead>
                      <CenteredCell>Trạng thái</CenteredCell>
                    </TableHead>
                    {canEditCatalog ? (
                      <TableHead>
                        <CenteredCell>Thao tác</CenteredCell>
                      </TableHead>
                    ) : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.branches.map((br) => {
                    const hasHistory =
                      state.orders.some((o) => o.branchId === br.id) ||
                      state.purchaseOrders.some((p) => p.branchId === br.id) ||
                      state.stocktakeHistory.some((s) => s.branchId === br.id);

                    return (
                      <TableRow key={br.id}>
                        <TableCell>
                          <strong>{br.name}</strong>
                        </TableCell>
                        <TableCell>{br.address}</TableCell>
                        <TableCell>
                          <CenteredCell>{br.phone}</CenteredCell>
                        </TableCell>
                        <TableCell>
                          <CenteredCell>
                            {canEditCatalog ? (
                              <InlineRow>
                                <Switch
                                  checked={br.isActive}
                                  onCheckedChange={() =>
                                    handleToggleActive(br.id)
                                  }
                                  aria-label={`Trạng thái ${br.name}`}
                                />
                                <Badge
                                  variant={
                                    br.isActive ? "secondary" : "outline"
                                  }
                                >
                                  {br.isActive ? "Hoạt động" : "Ngưng"}
                                </Badge>
                              </InlineRow>
                            ) : (
                              <Badge
                                variant={br.isActive ? "secondary" : "outline"}
                              >
                                {br.isActive ? "Hoạt động" : "Ngưng"}
                              </Badge>
                            )}
                          </CenteredCell>
                        </TableCell>
                        {canEditCatalog ? (
                          <TableCell>
                            <CenteredCell>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={
                                  hasHistory || state.branches.length <= 1
                                }
                                onClick={() => handleDeleteBranch(br.id)}
                              >
                                <Trash2 />
                                Xóa
                              </Button>
                            </CenteredCell>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </LargeTableBox>
          </CardContent>
        </Card>
      </PageContainer>

      <CenteredFormDialog
        open={branchModalOpen}
        onOpenChange={setBranchModalOpen}
        title="Khai báo Chi nhánh mới"
        description="Hệ thống tự tạo sẵn Kho Lạnh và Kho Khô cho chi nhánh mới."
        footer={<Button onClick={handleCreateBranch}>Lưu chi nhánh</Button>}
      >
        <Stack gap="md">
          <FormFieldError message={branchErrors.get("form")} />
          <Stack gap="xs">
            <Label htmlFor="br-name">Tên chi nhánh</Label>
            <Input
              id="br-name"
              aria-invalid={Boolean(branchErrors.get("name"))}
              placeholder="Nhập tên chi nhánh..."
              value={brName}
              onChange={(e) => {
                setBrName(e.target.value);
                setBranchErrors((previous) => {
                  const next = new Map(previous);
                  next.delete("name");
                  next.delete("form");
                  return next;
                });
              }}
            />
            <FormFieldError message={branchErrors.get("name")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="br-addr">Địa chỉ</Label>
            <Input
              id="br-addr"
              aria-invalid={Boolean(branchErrors.get("address"))}
              placeholder="Nhập địa chỉ chi nhánh..."
              value={brAddr}
              onChange={(e) => {
                setBrAddr(e.target.value);
                setBranchErrors((previous) => {
                  const next = new Map(previous);
                  next.delete("address");
                  next.delete("form");
                  return next;
                });
              }}
            />
            <FormFieldError message={branchErrors.get("address")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="br-phone">Số điện thoại</Label>
            <Input
              id="br-phone"
              aria-invalid={Boolean(branchErrors.get("phone"))}
              placeholder="Nhập số điện thoại..."
              value={brPhone}
              onChange={(e) => {
                setBrPhone(e.target.value);
                setBranchErrors((previous) => {
                  const next = new Map(previous);
                  next.delete("phone");
                  next.delete("form");
                  return next;
                });
              }}
            />
            <FormFieldError message={branchErrors.get("phone")} />
          </Stack>
        </Stack>
      </CenteredFormDialog>
    </BackofficeLayout>
  );
}

export default BranchesPage;
