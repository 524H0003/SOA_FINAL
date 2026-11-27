import {
  Copy,
  CreditCard,
  DoorClosed,
  DoorOpen,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  QrCode,
  Trash2,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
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
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  CenteredFormDialog,
  FormFieldError,
  FullWidthSelectBox,
  GridLayout,
  InlineRow,
  MutedText,
  PageContainer,
  QrDisplayModal,
  Stack,
  SurfaceBox,
  TableCardBox,
  TableFloorFilterBar,
  TableSessionDetailBox,
  TableStatusBadge,
} from "@/components/layout/LayoutPrimitives";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type DiningTable,
  PERMISSIONS,
  type TableStatus,
} from "@/src/types/restaurant";
import {
  formatVnd,
  getElapsedMinutes,
  hasBitPermission,
} from "@/src/utils/formatters";

/** Formats elapsed table seating duration into natural Vietnamese text. */
function formatElapsedDining(openedAt: string): string {
  const mins = getElapsedMinutes(openedAt);
  if (mins < 1) {
    return "Vừa mở bàn";
  }
  if (mins < 60) {
    return `Ngồi ${mins} phút`;
  }
  return `Ngồi ${Math.floor(mins / 60)}g ${mins % 60}p`;
}

/** Returns operational subtitle matching each floor table status. */
function getFloorStatusHint(status: TableStatus): string {
  switch (status) {
    case "OCCUPIED":
      return "Khách đang dùng bữa";
    case "RESERVED":
      return "Khách đã đặt bàn trước";
    case "OUT_OF_SERVICE":
      return "Đang tạm ngưng bảo trì";
    case "AVAILABLE":
      return "Sẵn sàng đón khách";
  }
}

/**
 * Dining table management screen:
 *
 * - Admin/HTTT manages branch areas, table configuration & static QR identities
 * - Floor staff & managers operate live customer sessions & POS links
 */
function TablesPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { state, currentUser, refreshState, switchDemoRole } = useRestaurant();

  const [areaFilter, setAreaFilter] = useState<string>("ALL");
  const [customAreasByBranch, setCustomAreasByBranch] = useState<
    Record<string, readonly string[]>
  >({});
  const [qrTable, setQrTable] = useState<DiningTable | null>(null);
  const [addSheetOpen, setAddSheetOpen] = useState<boolean>(false);
  const [editingTableId, setEditingTableId] = useState<string | null>(null);
  const [newCode, setNewCode] = useState<string>("");
  const [newArea, setNewArea] = useState<string>("");
  const [newCap, setNewCap] = useState<string>("");
  const [tableErrors, setTableErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const [areaModalOpen, setAreaModalOpen] = useState<boolean>(false);
  const [newAreaInput, setNewAreaInput] = useState<string>("");
  const [editingAreaTarget, setEditingAreaTarget] = useState<string | null>(
    null,
  );
  const [renameAreaInput, setRenameAreaInput] = useState<string>("");

  const isAdmin = currentUser.role === "ADMIN";
  const canManageTables =
    isAdmin || hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE);

  const branchTables = state.tables.filter(
    (t) => t.branchId === state.activeBranchId,
  );
  const branch = state.branches.find((b) => b.id === state.activeBranchId);
  const tableAreas = branchTables.map((t) => t.areaName);
  const customAreas = customAreasByBranch[state.activeBranchId] ?? [];
  const areas = Array.from(new Set([...tableAreas, ...customAreas]));
  const areaSelectOptions =
    areas.length > 0 ? areas : ["Tầng 1", "Tầng 2", "Phòng VIP"];

  const visibleTables =
    areaFilter === "ALL"
      ? branchTables
      : branchTables.filter((t) => t.areaName === areaFilter);

  const occupiedCount = branchTables.filter(
    (t) => t.status === "OCCUPIED",
  ).length;
  const availableCount = branchTables.filter(
    (t) => t.status === "AVAILABLE",
  ).length;
  const reservedCount = branchTables.filter(
    (t) => t.status === "RESERVED",
  ).length;

  /** Opens a new dining table session. */
  async function handleOpenSession(tableId: string): Promise<void> {
    const res = await restaurantService.openTableSession(tableId);
    refreshState();
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Cancels a table reservation and restores available state. */
  async function handleCancelReservation(tableId: string): Promise<void> {
    const res = await restaurantService.cancelTableReservation(tableId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Closes an occupied table session with unpaid & cooking guards. */
  async function handleCloseSession(tableId: string): Promise<void> {
    const res = await restaurantService.closeTableSession(tableId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Opens modal to add a new table or edit an existing table record. */
  function openTableDialog(existing?: DiningTable): void {
    setTableErrors(new Map<string, string>());
    if (existing) {
      setEditingTableId(existing.id);
      setNewCode(existing.tableNumber);
      setNewArea(existing.areaName);
      setNewCap(String(existing.capacity));
    } else {
      setEditingTableId(null);
      setNewCode("");
      setNewArea(areaSelectOptions[0] ?? "Tầng 1");
      setNewCap("");
    }
    setAddSheetOpen(true);
  }

  /** Deletes an idle available dining table from the active branch. */
  async function handleDeleteTable(tbl: DiningTable): Promise<void> {
    const res = await restaurantService.deleteDiningTable(tbl.id);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    refreshState();
  }

  /** Validates inline fields and creates or updates a dining table record. */
  async function handleSaveTable(): Promise<void> {
    const errs = new Map<string, string>();
    const capNum = Number(newCap);
    if (newCode.trim().length === 0) {
      errs.set("code", "Vui lòng nhập mã bàn.");
    }
    if (newArea.trim().length === 0) {
      errs.set("area", "Vui lòng chọn khu vực bố trí bàn.");
    }
    if (newCap.trim().length === 0 || Number.isNaN(capNum) || capNum <= 0) {
      errs.set("cap", "Vui lòng nhập sức chứa khách hợp lệ (> 0).");
    }
    if (errs.size > 0) {
      setTableErrors(errs);
      return;
    }
    const res = editingTableId
      ? await restaurantService.updateDiningTable(editingTableId, {
          tableNumber: newCode,
          areaName: newArea,
          capacity: capNum,
        })
      : await restaurantService.addDiningTable(
          state.activeBranchId,
          newCode,
          newArea,
          capNum,
        );
    if (!res.ok) {
      setTableErrors(new Map([["code", res.message]]));
      return;
    }
    toast.success(res.message);
    setAddSheetOpen(false);
    setEditingTableId(null);
    setNewCode("");
    setNewArea("");
    setNewCap("");
    setTableErrors(new Map<string, string>());
    refreshState();
  }

  /** Adds a new seating area option to the active branch. */
  function handleAddArea(): void {
    const clean = newAreaInput.trim();
    if (clean.length === 0) {
      return;
    }
    if (areas.includes(clean)) {
      toast.error(`Khu vực "${clean}" đã tồn tại.`);
      return;
    }
    setCustomAreasByBranch((prev) => ({
      ...prev,
      [state.activeBranchId]: [...(prev[state.activeBranchId] ?? []), clean],
    }));
    setNewAreaInput("");
    toast.success(`Đã thêm khu vực "${clean}".`);
  }

  /** Saves renamed area across all branch tables & custom area list. */
  async function handleRenameAreaSave(oldName: string): Promise<void> {
    const cleanNew = renameAreaInput.trim();
    if (cleanNew.length === 0) {
      toast.error("Vui lòng nhập tên khu vực mới.");
      return;
    }
    if (cleanNew !== oldName && areas.includes(cleanNew)) {
      toast.error(`Khu vực "${cleanNew}" đã tồn tại.`);
      return;
    }
    const res = await restaurantService.renameTableArea(
      state.activeBranchId,
      oldName,
      cleanNew,
    );
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setCustomAreasByBranch((prev) => {
      const current = prev[state.activeBranchId] ?? [];
      return {
        ...prev,
        [state.activeBranchId]: current.map((a) =>
          a === oldName ? cleanNew : a,
        ),
      };
    });
    if (areaFilter === oldName) {
      setAreaFilter(cleanNew);
    }
    setEditingAreaTarget(null);
    toast.success(res.message);
    refreshState();
  }

  /** Removes a custom area that has zero assigned tables. */
  function handleDeleteArea(areaName: string): void {
    const count = branchTables.filter((t) => t.areaName === areaName).length;
    if (count > 0) {
      toast.error("Không thể xóa khu vực đang có bàn.");
      return;
    }
    setCustomAreasByBranch((prev) => ({
      ...prev,
      [state.activeBranchId]: (prev[state.activeBranchId] ?? []).filter(
        (a) => a !== areaName,
      ),
    }));
    if (areaFilter === areaName) {
      setAreaFilter("ALL");
    }
    toast.success(`Đã xóa khu vực "${areaName}".`);
  }

  /** Resolves active session QR link containing opaque token for a table. */
  function getQrUrlForTable(tbl: DiningTable): string | null {
    if (tbl.activeSessionId === null) {
      return null;
    }
    const sess = state.sessions.find((s) => s.id === tbl.activeSessionId);
    return sess ? `/menu?t=${sess.qrToken}` : null;
  }

  /** Copies secure QR menu URL to clipboard without switching staff role. */
  function handleCopyQrLink(tbl: DiningTable): void {
    const qrLink = getQrUrlForTable(tbl);
    if (!qrLink) {
      toast.error("Cần mở bàn phục vụ trước khi sao chép mã QR.");
      return;
    }
    const fullUrl = `${window.location.origin}${qrLink}`;
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(fullUrl);
    }
    toast.success(`Đã sao chép link QR bàn ${tbl.tableNumber}.`);
  }

  /** Navigates directly to customer QR menu URL using signed session token. */
  function handlePreviewCustomerQr(tbl: DiningTable): void {
    const qrLink = getQrUrlForTable(tbl);
    if (!qrLink) {
      toast.error("Cần mở phiên phục vụ trước khi tạo mã QR bảo mật cho bàn.");
      return;
    }
    switchDemoRole("CUSTOMER");
    setQrTable(null);
    navigate(qrLink);
  }

  return (
    <BackofficeLayout
      sectionTitle="Bàn ăn & Mã QR"
      requiredBit={PERMISSIONS.PAYMENT_MAN}
    >
      <PageContainer>
        <Stack gap="lg">
          <TableFloorFilterBar
            areas={areas}
            activeArea={areaFilter}
            onSelectArea={setAreaFilter}
            occupiedCount={occupiedCount}
            availableCount={availableCount}
            reservedCount={reservedCount}
            hideOperationalStats={isAdmin}
            trailingAction={
              canManageTables ? (
                <InlineRow gap="xs">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingAreaTarget(null);
                      setNewAreaInput("");
                      setAreaModalOpen(true);
                    }}
                  >
                    <Layers />
                    Khu vực
                  </Button>
                  <Button size="sm" onClick={() => openTableDialog()}>
                    <Plus />
                    Thêm bàn mới
                  </Button>
                </InlineRow>
              ) : undefined
            }
          />

          {visibleTables.length === 0 ? (
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UtensilsCrossed />
                </EmptyMedia>
                <EmptyTitle>Không có bàn ăn nào trong khu vực này</EmptyTitle>
                <EmptyDescription>
                  Thử chọn 'Tất cả khu vực' để xem toàn bộ sơ đồ bàn.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <GridLayout cols={3}>
              {visibleTables.map((tbl) => {
                const activeSess = tbl.activeSessionId
                  ? state.sessions.find((s) => s.id === tbl.activeSessionId)
                  : undefined;
                const sessOrders = tbl.activeSessionId
                  ? state.orders.filter(
                      (o) =>
                        o.sessionId === tbl.activeSessionId &&
                        o.status !== "CANCELLED",
                    )
                  : [];
                const sessTotal = sessOrders.reduce(
                  (acc, o) => acc + o.finalTotal,
                  0,
                );
                const unpaidCount = sessOrders.filter(
                  (o) => o.paymentStatus === "UNPAID",
                ).length;
                const hasCooking = sessOrders.some(
                  (o) =>
                    o.status === "PENDING_KITCHEN" || o.status === "PREPARING",
                );
                const elapsedLabel = activeSess
                  ? formatElapsedDining(activeSess.openedAt)
                  : undefined;
                const paymentLabel =
                  sessOrders.length > 0 ? "Đang dùng bữa" : "Chưa gọi món";

                return (
                  <TableCardBox
                    key={tbl.id}
                    isOccupied={!isAdmin && tbl.status === "OCCUPIED"}
                  >
                    <CardHeader>
                      <InlineRow justify="between">
                        <CardTitle>
                          Bàn {tbl.tableNumber} · {tbl.areaName}
                        </CardTitle>
                        {isAdmin ? (
                          <Badge variant="outline">{tbl.areaName}</Badge>
                        ) : (
                          <TableStatusBadge status={tbl.status} />
                        )}
                      </InlineRow>
                      <CardDescription>
                        {isAdmin
                          ? `Sức chứa tiêu chuẩn: ${tbl.capacity} khách`
                          : `Sức chứa: ${tbl.capacity} khách · ` +
                            getFloorStatusHint(tbl.status)}
                      </CardDescription>
                    </CardHeader>

                    <CardContent>
                      {isAdmin ? (
                        <SurfaceBox>
                          <Stack gap="xs">
                            <InlineRow justify="between">
                              <MutedText>Mã định danh bàn</MutedText>
                              <strong>{tbl.id}</strong>
                            </InlineRow>
                            <InlineRow justify="between">
                              <MutedText>Khu vực bố trí</MutedText>
                              <span>{tbl.areaName}</span>
                            </InlineRow>
                          </Stack>
                        </SurfaceBox>
                      ) : (
                        <TableSessionDetailBox
                          status={tbl.status}
                          elapsedLabel={elapsedLabel}
                          paymentLabel={paymentLabel}
                          isPaidComplete={false}
                          roundCount={sessOrders.length}
                          subtotalVnd={formatVnd(sessTotal)}
                        />
                      )}
                    </CardContent>

                    <CardFooter>
                      <InlineRow justify="between">
                        {isAdmin ? (
                          <>
                            <InlineRow gap="xs">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openTableDialog(tbl)}
                              >
                                <Pencil />
                                Sửa bàn
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setQrTable(tbl)}
                              >
                                <QrCode />
                                QR bàn
                              </Button>
                            </InlineRow>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={tbl.status !== "AVAILABLE"}
                              onClick={() => handleDeleteTable(tbl)}
                            >
                              <Trash2 />
                              Xóa
                            </Button>
                          </>
                        ) : tbl.status === "OCCUPIED" ? (
                          unpaidCount > 0 ? (
                            <>
                              <Button
                                size="sm"
                                onClick={() => navigate(`/pos?table=${tbl.id}`)}
                              >
                                <CreditCard />
                                Vào POS thu tiền
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setQrTable(tbl)}
                              >
                                <QrCode />
                                QR bàn
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                disabled={hasCooking}
                                onClick={() => handleCloseSession(tbl.id)}
                              >
                                <DoorClosed />
                                {hasCooking ? "Bếp đang làm" : "Trả bàn trống"}
                              </Button>
                              <InlineRow gap="xs">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    navigate(`/pos?table=${tbl.id}`)
                                  }
                                >
                                  <CreditCard />
                                  POS
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setQrTable(tbl)}
                                >
                                  <QrCode />
                                  QR bàn
                                </Button>
                              </InlineRow>
                            </>
                          )
                        ) : tbl.status === "RESERVED" ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleOpenSession(tbl.id)}
                            >
                              <DoorOpen />
                              Khách đã đến
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCancelReservation(tbl.id)}
                            >
                              <XCircle />
                              Hủy giữ chỗ
                            </Button>
                          </>
                        ) : tbl.status === "AVAILABLE" ? (
                          <Button
                            size="sm"
                            onClick={() => handleOpenSession(tbl.id)}
                          >
                            <DoorOpen />
                            Mở bàn đón khách
                          </Button>
                        ) : (
                          <MutedText>Bàn đang tạm ngưng phục vụ</MutedText>
                        )}
                      </InlineRow>
                    </CardFooter>
                  </TableCardBox>
                );
              })}
            </GridLayout>
          )}
        </Stack>
      </PageContainer>

      <QrDisplayModal
        open={qrTable !== null}
        onOpenChange={(open) => {
          if (!open) {
            setQrTable(null);
          }
        }}
        branchName={branch?.name ?? qrTable?.branchId ?? ""}
        tableNumber={qrTable?.tableNumber ?? ""}
        qrValue={
          qrTable && getQrUrlForTable(qrTable)
            ? `${window.location.origin}${getQrUrlForTable(qrTable)}`
            : ""
        }
        guideText="Quét mã để xem thực đơn & gọi món"
        actions={
          qrTable ? (
            <>
              <Button
                variant="outline"
                disabled={getQrUrlForTable(qrTable) === null}
                onClick={() => handlePreviewCustomerQr(qrTable)}
              >
                <ExternalLink />
                Xem thử
              </Button>
              <Button
                disabled={getQrUrlForTable(qrTable) === null}
                onClick={() => handleCopyQrLink(qrTable)}
              >
                <Copy />
                Sao chép link
              </Button>
            </>
          ) : null
        }
      />

      {canManageTables ? (
        <>
          <CenteredFormDialog
            open={addSheetOpen}
            onOpenChange={setAddSheetOpen}
            title={
              editingTableId ? "Chỉnh sửa thông tin bàn" : "Thêm bàn ăn mới"
            }
            description="Khai báo hoặc cập nhật sơ đồ bàn chi nhánh hiện tại."
            footer={
              <Button onClick={handleSaveTable}>
                {editingTableId ? "Lưu thay đổi" : "Lưu bàn mới"}
              </Button>
            }
          >
            <Stack gap="md">
              <Stack gap="xs">
                <Label htmlFor="tbl-code">Mã bàn</Label>
                <Input
                  id="tbl-code"
                  aria-invalid={Boolean(tableErrors.get("code"))}
                  placeholder="Nhập mã bàn..."
                  value={newCode}
                  onChange={(e) => {
                    setNewCode(e.target.value);
                    setTableErrors((prev) => {
                      const next = new Map(prev);
                      next.delete("code");
                      return next;
                    });
                  }}
                />
                <FormFieldError message={tableErrors.get("code")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="tbl-area">Khu vực</Label>
                <FullWidthSelectBox>
                  <Select
                    value={newArea}
                    onValueChange={(v) => {
                      if (v) {
                        setNewArea(v);
                        setTableErrors((prev) => {
                          const next = new Map(prev);
                          next.delete("area");
                          return next;
                        });
                      }
                    }}
                  >
                    <SelectTrigger
                      id="tbl-area"
                      aria-invalid={Boolean(tableErrors.get("area"))}
                    >
                      <SelectValue>
                        {newArea || "Chọn khu vực bố trí bàn..."}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {areaSelectOptions.map((area) => (
                        <SelectItem key={area} value={area}>
                          {area}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FullWidthSelectBox>
                <FormFieldError message={tableErrors.get("area")} />
              </Stack>

              <Stack gap="xs">
                <Label htmlFor="tbl-cap">Sức chứa (số khách)</Label>
                <Input
                  id="tbl-cap"
                  type="number"
                  min="1"
                  aria-invalid={Boolean(tableErrors.get("cap"))}
                  placeholder="Nhập số khách..."
                  value={newCap}
                  onChange={(e) => {
                    setNewCap(e.target.value);
                    setTableErrors((prev) => {
                      const next = new Map(prev);
                      next.delete("cap");
                      return next;
                    });
                  }}
                />
                <FormFieldError message={tableErrors.get("cap")} />
              </Stack>
            </Stack>
          </CenteredFormDialog>

          <CenteredFormDialog
            open={areaModalOpen}
            onOpenChange={setAreaModalOpen}
            size="lg"
            title="Quản lý khu vực bàn"
            description="Thiết lập danh sách tầng / phòng VIP theo mặt bằng nhà hàng."
            footer={
              <Button onClick={() => setAreaModalOpen(false)}>Xong</Button>
            }
          >
            <Stack gap="md">
              <div className="flex items-center gap-2">
                <Input
                  value={newAreaInput}
                  onChange={(e) => setNewAreaInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddArea();
                    }
                  }}
                  placeholder="Nhập tên khu vực mới (VD: Sân thượng)..."
                  className="min-w-0 flex-1"
                />
                <Button className="shrink-0" onClick={handleAddArea}>
                  <Plus />
                  Thêm
                </Button>
              </div>

              <Stack gap="xs">
                {areas.map((areaName) => {
                  const tableCount = branchTables.filter(
                    (t) => t.areaName === areaName,
                  ).length;
                  const isEditingThis = editingAreaTarget === areaName;
                  return (
                    <SurfaceBox key={areaName}>
                      {isEditingThis ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={renameAreaInput}
                            onChange={(e) => setRenameAreaInput(e.target.value)}
                            className="min-w-0 flex-1"
                          />
                          <Button
                            size="sm"
                            className="shrink-0"
                            onClick={() => handleRenameAreaSave(areaName)}
                          >
                            Lưu
                          </Button>
                        </div>
                      ) : (
                        <InlineRow justify="between">
                          <InlineRow gap="xs">
                            <strong>{areaName}</strong>
                            <Badge variant="outline">{tableCount} bàn</Badge>
                          </InlineRow>
                          <InlineRow gap="xs">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingAreaTarget(areaName);
                                setRenameAreaInput(areaName);
                              }}
                            >
                              <Pencil />
                              Đổi tên
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={tableCount > 0}
                              onClick={() => handleDeleteArea(areaName)}
                            >
                              <Trash2 />
                            </Button>
                          </InlineRow>
                        </InlineRow>
                      )}
                    </SurfaceBox>
                  );
                })}
              </Stack>
            </Stack>
          </CenteredFormDialog>
        </>
      ) : null}
    </BackofficeLayout>
  );
}

export default TablesPage;
