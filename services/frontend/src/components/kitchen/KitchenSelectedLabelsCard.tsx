import { Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CenteredCell } from "@/src/components/layout/LayoutPrimitives";

/**
 * Summary item for a selected label in the kitchen print queue.
 */
export interface SelectedLabelSummaryItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly durationLabel: string;
  readonly storageCondition: string;
}

/**
 * Props for the KitchenSelectedLabelsCard component.
 */
export interface KitchenSelectedLabelsCardProps {
  readonly items: readonly SelectedLabelSummaryItem[];
  readonly onRemove: (id: string) => void;
}

/**
 * Structured table of selected items queued for printing, with trash remove
 * button.
 */
export function KitchenSelectedLabelsCard({
  items,
  onRemove,
}: KitchenSelectedLabelsCardProps): React.JSX.Element | null {
  if (items.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Đã chọn ({items.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[145px] py-3 text-sm font-semibold">
                  Mã
                </TableHead>
                <TableHead className="py-3 text-sm font-semibold">
                  Sản phẩm
                </TableHead>
                <TableHead className="py-3 text-sm font-semibold">
                  <CenteredCell>Chuẩn HSD</CenteredCell>
                </TableHead>
                <TableHead className="py-3 text-sm font-semibold">
                  <CenteredCell>Nhiệt độ bảo quản</CenteredCell>
                </TableHead>
                <TableHead className="w-[90px] py-3 text-sm font-semibold">
                  <CenteredCell>Bỏ chọn</CenteredCell>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="py-3 font-mono text-[15px] font-medium">
                    {item.code}
                  </TableCell>
                  <TableCell className="py-3 text-[15px] font-semibold">
                    {item.name}
                  </TableCell>
                  <TableCell className="py-3">
                    <CenteredCell>
                      <Badge
                        variant="outline"
                        className="px-2.5 py-0.5 text-sm"
                      >
                        {item.durationLabel}
                      </Badge>
                    </CenteredCell>
                  </TableCell>
                  <TableCell className="py-3 text-[15px]">
                    <CenteredCell>{item.storageCondition}</CenteredCell>
                  </TableCell>
                  <TableCell className="py-3">
                    <CenteredCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Bỏ chọn ${item.name}`}
                        onClick={() => onRemove(item.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </CenteredCell>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
