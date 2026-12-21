/** Modal allowing KDS staff to review BOM ingredients and load shift temp memory. */

import { CheckSquare, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CenteredCell,
  CenteredFormDialog,
  CompactNumberField,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";

import type { KdsPrepItem } from "./useKdsShiftPrep";

/** Props for the KDS Start-of-Shift Ingredient Preparation modal. */
export interface KdsShiftPrepDialogProps {
  /** Whether modal is open. */
  readonly open: boolean;
  /** Toggles modal visibility. */
  readonly onOpenChange: (open: boolean) => void;
  /** Draft ingredient preparation items derived from menu BOM & synced stock. */
  readonly draftItems: readonly KdsPrepItem[];
  /** Editable quantity strings keyed by ingredientId. */
  readonly qtyInputs: ReadonlyMap<string, string>;
  /** Updates editable quantity input for one ingredient. */
  readonly onUpdateQty: (ingredientId: string, val: string) => void;
  /** Re-synchronizes quantities from current warehouse inventory state. */
  readonly onSyncFromStock: () => void;
  /** Confirms and loads values into KDS temporary memory without touching DB. */
  readonly onConfirmLoad: () => void;
}

/** Renders the BOM-based start-of-shift prep modal for KDS temporary memory. */
export function KdsShiftPrepDialog({
  open,
  onOpenChange,
  draftItems,
  qtyInputs,
  onUpdateQty,
  onSyncFromStock,
  onConfirmLoad,
}: KdsShiftPrepDialogProps): React.JSX.Element {
  return (
    <CenteredFormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Chuẩn bị nguyên liệu đầu ca (Nạp bộ nhớ tạm KDS)"
      description={
        "Danh sách nguyên liệu tổng hợp theo định mức (BOM) thực đơn và đồng " +
        "bộ tồn kho hiện tại. Xác nhận sẽ nạp vào bộ nhớ tạm KDS để cảnh báo " +
        "hết món tức thì mà không trừ database kho."
      }
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button
            disabled={draftItems.length === 0}
            onClick={onConfirmLoad}
          >
            <CheckSquare />
            Xác nhận nạp bộ nhớ tạm KDS
          </Button>
        </>
      }
    >
      <Stack gap="md">
        <InlineRow justify="between">
          <MutedText>
            Tổng cộng {draftItems.length} nguyên liệu có trong công thức món.
          </MutedText>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onSyncFromStock}
          >
            <RefreshCw />
            Đồng bộ lại tồn kho
          </Button>
        </InlineRow>

        {draftItems.length === 0 ? (
          <MutedText>
            Chưa có nguyên liệu định mức (BOM) nào được gắn với thực đơn.
          </MutedText>
        ) : (
          <LargeTableBox>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU nhà hàng</TableHead>
                  <TableHead>Nguyên liệu</TableHead>
                  <TableHead>Món sử dụng</TableHead>
                  <TableHead>
                    <CenteredCell>Tồn đồng bộ kho</CenteredCell>
                  </TableHead>
                  <TableHead>
                    <CenteredCell>SL nạp ca KDS</CenteredCell>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {draftItems.map((item) => (
                  <TableRow key={item.ingredientId}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-xs">
                        {item.sku || "—"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <strong>{item.name}</strong> ({item.unit})
                    </TableCell>
                    <TableCell>
                      <MutedText>
                        {item.relatedDishNames.slice(0, 3).join(", ")}
                        {item.relatedDishNames.length > 3
                          ? ` +${item.relatedDishNames.length - 3}`
                          : ""}
                      </MutedText>
                    </TableCell>
                    <TableCell>
                      <CenteredCell>
                        <MetricValue>
                          {item.syncedStockQty} {item.unit}
                        </MetricValue>
                      </CenteredCell>
                    </TableCell>
                    <TableCell>
                      <CenteredCell>
                        <CompactNumberField>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={qtyInputs.get(item.ingredientId) ?? ""}
                            onChange={(e) =>
                              onUpdateQty(item.ingredientId, e.target.value)
                            }
                          />
                        </CompactNumberField>
                      </CenteredCell>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </LargeTableBox>
        )}
      </Stack>
    </CenteredFormDialog>
  );
}
