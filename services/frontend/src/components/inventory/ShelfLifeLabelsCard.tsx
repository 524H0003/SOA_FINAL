import { Ban, CheckCircle2, Clock, Trash2 } from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTimeVn } from "@/src/components/inventory/inventoryHelpers";
import {
  CenteredCell,
  CenteredFormDialog,
  EmptyState,
  InlineRow,
  LargeTableBox,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/restaurantService";
import type {
  ShelfLifeLabel,
  ShelfLifeLabelStatus,
} from "@/src/types/restaurant";

/** Props for ShelfLifeLabelsCard displaying active & pending-disposal labels. */
export interface ShelfLifeLabelsCardProps {
  /** Tracked shelf-life labels list. */
  readonly labels: readonly ShelfLifeLabel[];
  /** Kitchen role can report ACTIVE labels for disposal. */
  readonly canReportDisposal?: boolean;
  /** Manager role can approve PENDING_DISPOSAL labels. */
  readonly canApproveDisposal?: boolean;
  /** Admin role can cancel erroneously printed labels. */
  readonly canCancelAdmin?: boolean;
  /** Current actor display name for audit logs. */
  readonly actorName: string;
  /** Reloads synchronized state after label lifecycle mutation. */
  readonly onRefresh: () => void;
}

function getStatusBadge(status: ShelfLifeLabelStatus): React.JSX.Element {
  switch (status) {
    case "ACTIVE":
      return <Badge variant="default">Đang sử dụng</Badge>;
    case "PENDING_DISPOSAL":
      return <Badge variant="destructive">Chờ duyệt hủy</Badge>;
    case "DISPOSED":
      return <Badge variant="secondary">Đã hủy / Thanh lý</Badge>;
  }
}

/** Shared table card for shelf-life label lifecycle (Report, Approve, Cancel). */
export function ShelfLifeLabelsCard({
  labels,
  canReportDisposal = false,
  canApproveDisposal = false,
  canCancelAdmin = false,
  actorName,
  onRefresh,
}: ShelfLifeLabelsCardProps): React.JSX.Element {
  const [reportTarget, setReportTarget] = useState<ShelfLifeLabel | null>(null);
  const [disposalNote, setDisposalNote] = useState("");
  const [busyId, setBusyId] = useState<string>("");

  const visibleLabels = labels
    .slice()
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  async function handleConfirmReport(): Promise<void> {
    if (!reportTarget) {
      return;
    }
    const note = disposalNote.trim() || "Hết hạn sử dụng / Hỏng";
    setBusyId(reportTarget.id);
    const res = await restaurantService.reportLabelForDisposal(
      reportTarget.id,
      note,
    );
    setBusyId("");
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    setReportTarget(null);
    setDisposalNote("");
    onRefresh();
  }

  async function handleApproveDisposal(labelId: string): Promise<void> {
    setBusyId(labelId);
    const res = await restaurantService.approveLabelDisposal(
      labelId,
      actorName,
    );
    setBusyId("");
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  }

  async function handleAdminCancel(labelId: string): Promise<void> {
    setBusyId(labelId);
    const res = await restaurantService.cancelShelfLifeLabelByAdmin(
      labelId,
      actorName,
    );
    setBusyId("");
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onRefresh();
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Tem Date đã in & Theo dõi hết hạn</CardTitle>
          <CardDescription>
            Theo dõi vòng đời tem NVL khui gói &amp; BTP sơ chế: Bếp báo hủy,
            Quản lý duyệt hủy tem (không trừ tồn kho vật lý), hoặc Admin hủy tem
            in lỗi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {visibleLabels.length === 0 ? (
            <EmptyState
              icon={<Clock />}
              title="Chưa có tem Date nào được ghi nhận"
              description="Chọn NVL hoặc BTP và nhấn Xác nhận in tem để lưu lịch sử."
            />
          ) : (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mặt hàng</TableHead>
                    <TableHead>Loại / Định lượng</TableHead>
                    <TableHead>Giờ bắt đầu</TableHead>
                    <TableHead>Hết hạn hiệu lực</TableHead>
                    <TableHead>Ngày cập nhật</TableHead>
                    <TableHead>Lý do báo hủy</TableHead>
                    <TableHead>
                      <CenteredCell>Trạng thái</CenteredCell>
                    </TableHead>
                    <TableHead>
                      <CenteredCell>Thao tác</CenteredCell>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleLabels.slice(0, 30).map((lbl) => (
                    <TableRow key={lbl.id}>
                      <TableCell>
                        <strong className="block max-w-[220px] truncate">
                          {lbl.itemName}
                        </strong>
                      </TableCell>
                      <TableCell>
                        <Stack gap="xs">
                          <Badge variant="outline">
                            {lbl.labelType === "RAW_OPENED"
                              ? "NVL Khui"
                              : "BTP Sơ chế"}
                          </Badge>
                          <MutedText>{lbl.batchQtyLabel}</MutedText>
                        </Stack>
                      </TableCell>
                      <TableCell>{formatDateTimeVn(lbl.startedAt)}</TableCell>
                      <TableCell>
                        {formatDateTimeVn(lbl.effectiveExpiryAt)}
                      </TableCell>
                      <TableCell>
                        {formatDateTimeVn(
                          lbl.updatedAt ??
                            lbl.disposedAt ??
                            lbl.reportedAt ??
                            lbl.startedAt,
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground block max-w-[200px] text-xs">
                          {lbl.disposalNote || "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          {getStatusBadge(lbl.status)}
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <InlineRow gap="xs">
                            {canReportDisposal && lbl.status === "ACTIVE" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === lbl.id}
                                onClick={() => {
                                  setReportTarget(lbl);
                                  setDisposalNote("");
                                }}
                              >
                                <Trash2 />
                                Báo hủy
                              </Button>
                            ) : null}
                            {canApproveDisposal &&
                            lbl.status === "PENDING_DISPOSAL" ? (
                              <Button
                                size="sm"
                                disabled={busyId === lbl.id}
                                onClick={() =>
                                  void handleApproveDisposal(lbl.id)
                                }
                              >
                                <CheckCircle2 />
                                Duyệt hủy
                              </Button>
                            ) : null}
                            {canCancelAdmin && lbl.status !== "DISPOSED" ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={busyId === lbl.id}
                                onClick={() => void handleAdminCancel(lbl.id)}
                              >
                                <Ban />
                                Hủy tem lỗi
                              </Button>
                            ) : null}
                          </InlineRow>
                        </CenteredCell>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LargeTableBox>
          )}
        </CardContent>
      </Card>

      <CenteredFormDialog
        open={reportTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReportTarget(null);
          }
        }}
        size="md"
        title={`Báo hủy lô hết hạn — ${reportTarget?.itemName ?? ""}`}
        description="Chuyển tem sang trạng thái Chờ duyệt hủy để Quản lý xác nhận trừ tồn."
        footer={
          <>
            <Button variant="outline" onClick={() => setReportTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="destructive"
              disabled={busyId !== ""}
              onClick={() => void handleConfirmReport()}
            >
              Xác nhận báo hủy
            </Button>
          </>
        }
      >
        <Stack gap="xs">
          <Label htmlFor="label-disposal-note">Lý do hủy lô</Label>
          <Input
            id="label-disposal-note"
            placeholder="Ví dụ: Quá hạn bảo quản cuối ca, biến chất..."
            value={disposalNote}
            onChange={(e) => setDisposalNote(e.target.value)}
          />
        </Stack>
      </CenteredFormDialog>
    </>
  );
}
