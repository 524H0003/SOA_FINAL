import {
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
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";





import { type TablesController } from "./useTablesController";

/** Dialog group for table creation, renaming and area management. */
export function TablesDialogs({
  ctrl,
}: {
  /** Tables tab controller supplying state and handlers. */
  readonly ctrl: TablesController;
}): React.JSX.Element {
  const {
    addSheetOpen, setAddSheetOpen, editingTableId,
    newCode, setNewCode, newArea, setNewArea, newCap, setNewCap, tableErrors, setTableErrors,
    areaModalOpen, setAreaModalOpen, newAreaInput, setNewAreaInput,
    editingAreaTarget, setEditingAreaTarget, renameAreaInput, setRenameAreaInput,
    branchTables, areas, areaSelectOptions,
    handleSaveTable, handleAddArea, handleRenameAreaSave, handleDeleteArea,
  } = ctrl;
  return (
    <>
          <CenteredFormDialog
            open={addSheetOpen}
            onOpenChange={setAddSheetOpen}
            title={
              editingTableId ? "Chỉnh sửa thông tin bàn" : "Thêm bàn ăn mới"
            }
            description="Khai báo hoặc cập nhật sơ đồ bàn của nhà hàng."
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
                  className="flex-1 min-w-0"
                />
                <Button className="shrink-0" onClick={handleAddArea}>
                  <Plus />
                  Thêm
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                            className="flex-1 min-w-0"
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
              </div>
            </Stack>
          </CenteredFormDialog>
    </>
  );
}