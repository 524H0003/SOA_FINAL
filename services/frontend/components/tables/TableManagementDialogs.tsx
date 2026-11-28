import {
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  CenteredFormDialog,
  FormFieldError,
  FullWidthSelectBox,
  InlineRow,
  QrDisplayModal,
  Stack,
  SurfaceBox,
} from "@/components/layout/LayoutPrimitives";
import type { DiningTable } from "@/src/types/restaurant";

/** Props for TableManagementDialogs. */
export interface TableManagementDialogsProps {
  /** Active branch name. */
  readonly branchName: string;
  /** Table currently shown in QR modal, or null. */
  readonly qrTable: DiningTable | null;
  /** Resolves relative QR path for a table. */
  readonly getQrUrlForTable: (table: DiningTable) => string | null;
  /** Closes QR display modal. */
  readonly onCloseQr: () => void;
  /** Opens customer preview of table QR link. */
  readonly onPreviewCustomerQr: (table: DiningTable) => void;
  /** Copies full QR link to clipboard. */
  readonly onCopyQrLink: (table: DiningTable) => void;
  /** Whether current user can create/edit tables and areas. */
  readonly canManageTables: boolean;
  /** Add/Edit table dialog visibility. */
  readonly addSheetOpen: boolean;
  /** Toggles add/edit table dialog. */
  readonly onAddSheetOpenChange: (open: boolean) => void;
  /** Table id being edited, or null when adding. */
  readonly editingTableId: string | null;
  /** Draft table code. */
  readonly newCode: string;
  /** Draft area name. */
  readonly newArea: string;
  /** Draft capacity text. */
  readonly newCap: string;
  /** Available seating area options. */
  readonly areaSelectOptions: readonly string[];
  /** Validation errors for table form. */
  readonly tableErrors: ReadonlyMap<string, string>;
  /** Updates draft table code. */
  readonly onNewCodeChange: (val: string) => void;
  /** Updates draft area name. */
  readonly onNewAreaChange: (val: string) => void;
  /** Updates draft capacity text. */
  readonly onNewCapChange: (val: string) => void;
  /** Saves table form. */
  readonly onSaveTable: () => void;
  /** Manage areas dialog visibility. */
  readonly areaModalOpen: boolean;
  /** Toggles manage areas dialog. */
  readonly onAreaModalOpenChange: (open: boolean) => void;
  /** All branch seating area names. */
  readonly areas: readonly string[];
  /** All branch dining tables (for per-area count). */
  readonly branchTables: readonly DiningTable[];
  /** New area draft input. */
  readonly newAreaInput: string;
  /** Updates new area input. */
  readonly onNewAreaInputChange: (val: string) => void;
  /** Adds a new seating area. */
  readonly onAddArea: () => void;
  /** Area currently being renamed, or null. */
  readonly editingAreaTarget: string | null;
  /** Rename draft input. */
  readonly renameAreaInput: string;
  /** Updates rename area input. */
  readonly onRenameAreaInputChange: (val: string) => void;
  /** Starts editing an area name. */
  readonly onStartRenameArea: (areaName: string) => void;
  /** Commits renamed area. */
  readonly onSaveRenameArea: (oldName: string) => void;
  /** Deletes an empty custom area. */
  readonly onDeleteArea: (areaName: string) => void;
}

/** QR Display, Add/Edit Table, and Manage Areas dialogs for TablesPage. */
export function TableManagementDialogs({
  branchName,
  qrTable,
  getQrUrlForTable,
  onCloseQr,
  onPreviewCustomerQr,
  onCopyQrLink,
  canManageTables,
  addSheetOpen,
  onAddSheetOpenChange,
  editingTableId,
  newCode,
  newArea,
  newCap,
  areaSelectOptions,
  tableErrors,
  onNewCodeChange,
  onNewAreaChange,
  onNewCapChange,
  onSaveTable,
  areaModalOpen,
  onAreaModalOpenChange,
  areas,
  branchTables,
  newAreaInput,
  onNewAreaInputChange,
  onAddArea,
  editingAreaTarget,
  renameAreaInput,
  onRenameAreaInputChange,
  onStartRenameArea,
  onSaveRenameArea,
  onDeleteArea,
}: TableManagementDialogsProps): React.JSX.Element {
  return (
    <>
      <QrDisplayModal
        open={qrTable !== null}
        onOpenChange={(open) => {
          if (!open) {
            onCloseQr();
          }
        }}
        branchName={branchName || qrTable?.branchId || ""}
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
                onClick={() => onPreviewCustomerQr(qrTable)}
              >
                <ExternalLink />
                Xem thử
              </Button>
              <Button
                disabled={getQrUrlForTable(qrTable) === null}
                onClick={() => onCopyQrLink(qrTable)}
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
            onOpenChange={onAddSheetOpenChange}
            title={
              editingTableId ? "Chỉnh sửa thông tin bàn" : "Thêm bàn ăn mới"
            }
            description="Khai báo hoặc cập nhật sơ đồ bàn chi nhánh hiện tại."
            footer={
              <Button onClick={onSaveTable}>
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
                  onChange={(e) => onNewCodeChange(e.target.value)}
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
                        onNewAreaChange(v);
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
                  onChange={(e) => onNewCapChange(e.target.value)}
                />
                <FormFieldError message={tableErrors.get("cap")} />
              </Stack>
            </Stack>
          </CenteredFormDialog>

          <CenteredFormDialog
            open={areaModalOpen}
            onOpenChange={onAreaModalOpenChange}
            size="lg"
            title="Quản lý khu vực bàn"
            description="Thiết lập danh sách tầng / phòng VIP theo mặt bằng nhà hàng."
            footer={
              <Button onClick={() => onAreaModalOpenChange(false)}>Xong</Button>
            }
          >
            <Stack gap="md">
              <div className="flex items-center gap-2">
                <Input
                  value={newAreaInput}
                  onChange={(e) => onNewAreaInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onAddArea();
                    }
                  }}
                  placeholder="Nhập tên khu vực mới (VD: Sân thượng)..."
                  className="min-w-0 flex-1"
                />
                <Button className="shrink-0" onClick={onAddArea}>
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
                            onChange={(e) =>
                              onRenameAreaInputChange(e.target.value)
                            }
                            className="min-w-0 flex-1"
                          />
                          <Button
                            size="sm"
                            className="shrink-0"
                            onClick={() => onSaveRenameArea(areaName)}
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
                              onClick={() => onStartRenameArea(areaName)}
                            >
                              <Pencil />
                              Đổi tên
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={tableCount > 0}
                              onClick={() => onDeleteArea(areaName)}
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
    </>
  );
}
