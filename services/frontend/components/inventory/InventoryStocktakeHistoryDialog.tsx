import { CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Badge,
  CenteredCell,
  CenteredFormDialog,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  LargeTableBox,
  MetricValue,
  RefCodeText,
} from "@/components/layout/LayoutPrimitives";
import { formatDateTimeVn } from "./inventoryHelpers";
import type { StocktakeRecord } from "@/src/types/restaurant";

/** Props for stocktake history dialog. */
export interface InventoryStocktakeHistoryDialogProps {
  /** Stocktake history modal open state. */
  readonly historyModalOpen: boolean;
  /** Stocktake history modal open setter. */
  readonly setHistoryModalOpen: (open: boolean) => void;
  /** Active branch display name. */
  readonly activeBranchName: string;
  /** Branch stocktake history records. */
  readonly branchStocktakeHistory: readonly StocktakeRecord[];
}

/** Renders Stocktake History modal. */
export function InventoryStocktakeHistoryDialog(
  p: InventoryStocktakeHistoryDialogProps,
): React.JSX.Element {
  const {
    historyModalOpen,
    setHistoryModalOpen,
    activeBranchName,
    branchStocktakeHistory,
  } = p;

  return (
    <CenteredFormDialog
      open={historyModalOpen}
      onOpenChange={setHistoryModalOpen}
      size="lg"
      title={`Lịch sử Báo cáo kiểm kê — ${activeBranchName}`}
      description={
        "Toàn bộ biên bản đối soát tồn kho cuối ngày đã lưu " +
        "tại chi nhánh này."
      }
      footer={<Button onClick={() => setHistoryModalOpen(false)}>Đóng</Button>}
    >
      {branchStocktakeHistory.length === 0 ? (
        <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CheckSquare />
            </EmptyMedia>
            <EmptyTitle>
              Chưa có biên bản kiểm kê nào tại chi nhánh này
            </EmptyTitle>
            <EmptyDescription>
              Nhấn Chốt kiểm kê cuối ngày sau khi đóng hết bàn để lưu báo cáo.
            </EmptyDescription>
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
                          rec.discrepancyCount > 0 ? "destructive" : "secondary"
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
  );
}
