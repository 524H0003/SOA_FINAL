import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { toast } from "@/src/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/restaurantService";
import {
  type DiningTable,
  PERMISSIONS,
  type TableStatus,
} from "@/src/types/restaurant";
import { getElapsedMinutes, hasBitPermission } from "@/src/utils/formatters";

/** Formats elapsed table seating duration into natural Vietnamese text. */
export function formatElapsedDining(openedAt: string): string {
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
export function getFloorStatusHint(status: TableStatus): string {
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
export function useTablesController() {
  const navigate = useNavigate();
  const { state, currentUser, refreshState } = useRestaurant();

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
  const canManageTables = hasBitPermission(
    currentUser.bitmask,
    PERMISSIONS.USER_WRITE,
  );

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
    const res = await await restaurantService.closeTableSession(tableId);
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
    const res = await await restaurantService.deleteDiningTable(tbl.id);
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
    const res = await (editingTableId
      ? restaurantService.updateDiningTable(editingTableId, {
          tableNumber: newCode,
          areaName: newArea,
          capacity: capNum,
        })
      : restaurantService.addDiningTable(
          state.activeBranchId,
          newCode,
          newArea,
          capNum,
        ));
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

  /** Copies secure QR menu URL to clipboard with HTTP fallback when Clipboard API is restricted. */
  async function handleCopyQrLink(tbl: DiningTable): Promise<void> {
    const qrLink = getQrUrlForTable(tbl);
    if (!qrLink) {
      toast.error("Cần mở bàn phục vụ trước khi sao chép mã QR.");
      return;
    }
    const fullUrl = `${window.location.origin}${qrLink}`;
    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(fullUrl);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = fullUrl;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      toast.error(`Không thể tự động sao chép. Link bàn: ${fullUrl}`);
      return;
    }
    toast.success(`Đã sao chép link QR bàn ${tbl.tableNumber}.`);
  }

  /** Opens customer QR menu preview without ending the staff session. */
  function handlePreviewCustomerQr(tbl: DiningTable): void {
    const qrLink = getQrUrlForTable(tbl);
    if (!qrLink) {
      toast.error("Cần mở phiên phục vụ trước khi tạo mã QR bảo mật cho bàn.");
      return;
    }
    window.open(qrLink, "_blank", "noopener,noreferrer");
    setQrTable(null);
  }

  return {
    navigate,
    state,
    currentUser,
    refreshState,
    areaFilter,
    setAreaFilter,
    customAreasByBranch,
    setCustomAreasByBranch,
    qrTable,
    setQrTable,
    addSheetOpen,
    setAddSheetOpen,
    editingTableId,
    setEditingTableId,
    newCode,
    setNewCode,
    newArea,
    setNewArea,
    newCap,
    setNewCap,
    tableErrors,
    setTableErrors,
    areaModalOpen,
    setAreaModalOpen,
    newAreaInput,
    setNewAreaInput,
    editingAreaTarget,
    setEditingAreaTarget,
    renameAreaInput,
    setRenameAreaInput,
    isAdmin,
    canManageTables,
    branchTables,
    branch,
    tableAreas,
    customAreas,
    areas,
    areaSelectOptions,
    visibleTables,
    occupiedCount,
    availableCount,
    reservedCount,
    handleOpenSession,
    handleCancelReservation,
    handleCloseSession,
    openTableDialog,
    handleDeleteTable,
    handleSaveTable,
    handleAddArea,
    handleRenameAreaSave,
    handleDeleteArea,
    getQrUrlForTable,
    handleCopyQrLink,
    handlePreviewCustomerQr,
  };
}
/** Controller state and actions used by the tables floor view. */
export type TablesController = ReturnType<typeof useTablesController>;
