import {
  BellRing,
  Check,
  Copy,
  CreditCard,
  DoorClosed,
  DoorOpen,
  Layers,
  Pencil,
  Plus,
  QrCode,
  Trash2,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import { toast } from "@/src/components/layout/PillToaster";
import {
  EmptyState,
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
} from "@/src/components/layout/LayoutPrimitives";
import { restaurantService } from "@/src/services/restaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatTimeShort, formatVnd } from "@/src/utils/formatters";

import {
  formatElapsedDining,
  getFloorStatusHint,
  type TablesController,
} from "./useTablesController";

/** Dining table floor map, reservation & merge/split management view. */
export function TablesFloorView({
  ctrl,
}: {
  /** Table controller state and floor action handlers. */
  readonly ctrl: TablesController;
}): React.JSX.Element {
  const {
    navigate,
    state,
    refreshState,
    areaFilter,
    setAreaFilter,
    qrTable,
    setQrTable,
    setAreaModalOpen,
    setEditingAreaTarget,
    setNewAreaInput,
    isAdmin,
    canManageTables,
    branch,
    areas,
    visibleTables,
    occupiedCount,
    availableCount,
    reservedCount,
    handleOpenSession,
    handleCancelReservation,
    handleCloseSession,
    openTableDialog,
    handleDeleteTable,
    getQrUrlForTable,
    handleCopyQrLink,
  } = ctrl;
  const openServiceCalls = (state.serviceCalls ?? []).filter(
    (c) => c.branchId === state.activeBranchId && !c.resolved,
  );

  async function handleResolveServiceCall(callId: string): Promise<void> {
    await restaurantService.resolveServiceCall(callId);
    toast.success("Đã tiếp nhận và hoàn tất yêu cầu gọi phục vụ.");
    refreshState();
  }

  return (
    <BackofficeLayout
      sectionTitle="Quản lý Bàn"
      anyOfMask={
        PERMISSIONS.PAYMENT_MAN |
        PERMISSIONS.ORDER_CREATE |
        PERMISSIONS.MENU_MANAGE
      }
    >
      <PageContainer>
        <Stack gap="lg">
          {!isAdmin && openServiceCalls.length > 0 ? (
            <SurfaceBox>
              <Stack gap="sm">
                <InlineRow justify="between">
                  <InlineRow gap="sm">
                    <BellRing className="size-4 text-amber-600" />
                    <strong>
                      Yêu cầu gọi phục vụ từ khách hàng (
                      {openServiceCalls.length})
                    </strong>
                  </InlineRow>
                </InlineRow>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {openServiceCalls.map((call) => (
                    <div
                      key={call.id}
                      className={
                        "flex items-center justify-between gap-2 " +
                        "bg-background rounded-lg border p-3"
                      }
                    >
                      <Stack gap="xs">
                        <InlineRow gap="xs">
                          <Badge variant="default">
                            Bàn {call.tableNumber || "?"}
                          </Badge>
                          <span className="text-sm font-medium">
                            {call.requestType}
                          </span>
                        </InlineRow>
                        <MutedText>{formatTimeShort(call.createdAt)}</MutedText>
                      </Stack>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleResolveServiceCall(call.id)}
                      >
                        <Check className="mr-1 size-3.5" />
                        Tiếp nhận / Hoàn tất
                      </Button>
                    </div>
                  ))}
                </div>
              </Stack>
            </SurfaceBox>
          ) : null}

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
                              <MutedText>Khu vực bố trí</MutedText>
                              <span>{tbl.areaName}</span>
                            </InlineRow>
                            <InlineRow justify="between">
                              <MutedText>Trạng thái</MutedText>
                              <TableStatusBadge status={tbl.status} />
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
                                onClick={() =>
                                  navigate(`/ops/pos?table=${tbl.id}`)
                                }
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
                                    navigate(`/ops/pos?table=${tbl.id}`)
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
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleOpenSession(tbl.id)}
                            >
                              <DoorOpen />
                              Mở bàn đón khách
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
        guideText={
          qrTable && getQrUrlForTable(qrTable)
            ? "Quét mã để xem thực đơn & gọi món"
            : "Bàn chưa mở — vui lòng bấm Mở bàn trước để tạo mã QR gọi món"
        }
        actions={
          qrTable ? (
            <InlineRow>
              <Button
                disabled={getQrUrlForTable(qrTable) === null}
                onClick={() => handleCopyQrLink(qrTable)}
              >
                <Copy />
                Sao chép link
              </Button>
            </InlineRow>
          ) : null
        }
      />
    </BackofficeLayout>
  );
}
