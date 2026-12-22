import { Button } from "@/components/ui/button";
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
import {
  CenteredFormDialog,
  LargeTableBox,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import type { ApiShrinkageResetAudit } from "@/src/services/api/inventory";
import { formatVnd } from "@/src/utils/formatters";
import { formatDateTimeVn } from "../inventoryHelpers";

/** Props for shrinkage reset and audit log dialogs in stocktake view. */
export interface InventoryStocktakeDialogsProps {
  /** Whether reset shrinkage dialog is open. */
  readonly resetModalOpen: boolean;
  /** Toggle reset shrinkage dialog open state. */
  readonly setResetModalOpen: (open: boolean) => void;
  /** Mandatory audit reason for resetting shrinkage. */
  readonly resetReason: string;
  /** Setter for reset reason input. */
  readonly setResetReason: (reason: string) => void;
  /** Confirms and posts shrinkage reset. */
  readonly onConfirmReset: () => void;
  /** Whether audit log history dialog is open. */
  readonly auditsModalOpen: boolean;
  /** Toggle audit log history dialog open state. */
  readonly setAuditsModalOpen: (open: boolean) => void;
  /** Immutable shrinkage reset audit entries. */
  readonly audits: readonly ApiShrinkageResetAudit[];
}

/** Renders shrinkage reset confirmation and audit log dialogs. */
export function InventoryStocktakeDialogs({
  resetModalOpen,
  setResetModalOpen,
  resetReason,
  setResetReason,
  onConfirmReset,
  auditsModalOpen,
  setAuditsModalOpen,
  audits,
}: InventoryStocktakeDialogsProps): React.JSX.Element {
  return (
    <>
      <CenteredFormDialog
        open={resetModalOpen}
        onOpenChange={setResetModalOpen}
        size="md"
        title="Reset khấu hao kiểm kê về 0"
        description="Thao tác này ghi nhận bất biến vào Accounting Audit Log."
        footer={
          <>
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={onConfirmReset}>Xác nhận Reset</Button>
          </>
        }
      >
        <Stack gap="xs">
          <Label htmlFor="shrinkage-reset-reason">
            Lý do bắt buộc (Audit Reason)
          </Label>
          <Input
            id="shrinkage-reset-reason"
            placeholder="Ví dụ: Đã đối soát hóa đơn điều chỉnh..."
            value={resetReason}
            onChange={(e) => setResetReason(e.target.value)}
          />
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={auditsModalOpen}
        onOpenChange={setAuditsModalOpen}
        size="lg"
        title="Nhật ký Audit Log Reset khấu hao"
        description="Lịch sử reset giá trị thất thoát không thể chỉnh sửa."
        footer={
          <Button variant="outline" onClick={() => setAuditsModalOpen(false)}>
            Đóng
          </Button>
        }
      >
        {audits.length === 0 ? (
          <MutedText>Chưa có bản ghi reset khấu hao nào.</MutedText>
        ) : (
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Người thực hiện</TableHead>
                  <TableHead>Giá trị cũ</TableHead>
                  <TableHead>Lý do</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audits.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>{formatDateTimeVn(a.reset_at)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {a.reset_by}
                    </TableCell>
                    <TableCell>
                      {formatVnd(Number(a.previous_shrinkage_value) || 0)}
                    </TableCell>
                    <TableCell>{a.reason}</TableCell>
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
