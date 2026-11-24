import {
  Copy,
  CreditCard,
  DoorClosed,
  DoorOpen,
  ExternalLink,
  Plus,
  QrCode,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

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
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  CenteredFormDialog,
  EmptyState,
  FormFieldError,
  GridLayout,
  InlineRow,
  MutedText,
  PageContainer,
  QrDisplayModal,
  Stack,
  TableCardBox,
  TableFloorFilterBar,
  TableSessionDetailBox,
  TableStatusBadge,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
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
 * Dining table floor management screen enabling RBAC-guarded table creation,
 * 1-tap area filtering, realistic session open/cancel/close, and QR link
 * copying without switching staff role.
 */
function TablesPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { state, currentUser, refreshState, switchDemoRole } = useRestaurant();

  const [areaFilter, setAreaFilter] = useState<string>("ALL");
  const [qrTable, setQrTable] = useState<DiningTable | null>(null);
  const [addSheetOpen, setAddSheetOpen] = useState<boolean>(false);
  const [newCode, setNewCode] = useState<string>("");
  const [newArea, setNewArea] = useState<string>("");
  const [newCap, setNewCap] = useState<string>("");
  const [tableErrors, setTableErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const canManageTables =
    currentUser.role === "ADMIN" ||
    hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE);

  const branchTables = state.tables.filter(
    (t) => t.branchId === state.activeBranchId,
  );
  const branch = state.branches.find((b) => b.id === state.activeBranchId);
  const areas = Array.from(new Set(branchTables.map((t) => t.areaName)));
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
  function handleOpenSession(tableId: string): void {
    const res = restaurantService.openTableSession(tableId);
    refreshState();
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Cancels a table reservation and restores available state. */
  function handleCancelReservation(tableId: string): void {
    const res = restaurantService.cancelTableReservation(tableId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Closes an occupied table session with unpaid & cooking guards. */
  function handleCloseSession(tableId: string): void {
    const res = restaurantService.closeTableSession(tableId);
    refreshState();
    if (res.ok) {
      toast.info(res.message);
    } else {
      toast.error(res.message);
    }
  }

  /** Validates inline fields and adds a new dining table record. */
  function handleCreateTable(): void {
    const errs = new Map<string, string>();
    const capNum = Number(newCap);
    if (newCode.trim().length === 0) {
      errs.set("code", "Vui lòng nhập mã bàn.");
    }
    if (newArea.trim().length === 0) {
      errs.set("area", "Vui lòng nhập khu vực bố trí bàn.");
    }
    if (newCap.trim().length === 0 || Number.isNaN(capNum) || capNum <= 0) {
      errs.set("cap", "Vui lòng nhập sức chứa khách hợp lệ (> 0).");
    }
    if (errs.size > 0) {
      setTableErrors(errs);
      return;
    }
    const res = restaurantService.addDiningTable(
      state.activeBranchId,
      newCode,
      newArea,
      capNum,
    );
    if (!res.ok) {
      setTableErrors(new Map([["code", res.message]]));
      return;
    }
    setAddSheetOpen(false);
    setNewCode("");
    setNewArea("");
    setNewCap("");
    setTableErrors(new Map<string, string>());
    refreshState();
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
      headerActions={
        canManageTables ? (
          <Button size="sm" onClick={() => setAddSheetOpen(true)}>
            <Plus />
            Thêm bàn mới
          </Button>
        ) : undefined
      }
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
          />

          {visibleTables.length === 0 ? (
            <EmptyState
              title="Không có bàn ăn nào trong khu vực này"
              description="Thử chọn 'Tất cả khu vực' để xem toàn bộ sơ đồ bàn."
            />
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
                    isOccupied={tbl.status === "OCCUPIED"}
                  >
                    <CardHeader>
                      <InlineRow justify="between">
                        <CardTitle>
                          Bàn {tbl.tableNumber} · {tbl.areaName}
                        </CardTitle>
                        <TableStatusBadge status={tbl.status} />
                      </InlineRow>
                      <CardDescription>
                        Sức chứa: {tbl.capacity} khách ·{" "}
                        {getFloorStatusHint(tbl.status)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <TableSessionDetailBox
                        status={tbl.status}
                        elapsedLabel={elapsedLabel}
                        paymentLabel={paymentLabel}
                        isPaidComplete={false}
                        roundCount={sessOrders.length}
                        subtotalVnd={formatVnd(sessTotal)}
                      />
                    </CardContent>
                    <CardFooter>
                      <InlineRow justify="between">
                        {tbl.status === "OCCUPIED" ? (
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
        <CenteredFormDialog
          open={addSheetOpen}
          onOpenChange={setAddSheetOpen}
          title="Thêm bàn ăn mới"
          description="Khai báo thêm bàn vào sơ đồ chi nhánh hiện tại."
          footer={
            <>
              <Button variant="outline" onClick={() => setAddSheetOpen(false)}>
                Hủy
              </Button>
              <Button onClick={handleCreateTable}>Lưu bàn mới</Button>
            </>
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
              <Input
                id="tbl-area"
                aria-invalid={Boolean(tableErrors.get("area"))}
                placeholder="Nhập khu vực..."
                value={newArea}
                onChange={(e) => {
                  setNewArea(e.target.value);
                  setTableErrors((prev) => {
                    const next = new Map(prev);
                    next.delete("area");
                    return next;
                  });
                }}
              />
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
      ) : null}
    </BackofficeLayout>
  );
}

export default TablesPage;
