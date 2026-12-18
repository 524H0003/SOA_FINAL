/**
 * Extended Inventory Operations: Stock Transfers, Pull-on-Demand Stocktakes,
 * Shrinkage Reset Audits, Two-Tier Availability Sync, and Order Traceability.
 */

import { inventoryApi } from "../api/inventory";
import type { OperationResult } from "./types";

/** Domain service for transfers, extended stocktake, availability, and trace. */
export class InventoryExtendedService {
  /** Creates a stock transfer from MAIN to ZONE warehouse. */
  public async createStockTransfer(data: {
    documentNo: string;
    sourceWarehouseId: string;
    destWarehouseId: string;
    lines: readonly {
      ingredientId: string;
      lotNo: string;
      expiryDate: string;
      requestedQty: number;
      unit: string;
    }[];
    notes?: string;
  }): Promise<OperationResult<{ id: string }>> {
    const res = await inventoryApi.createStockTransfer({
      document_no: data.documentNo,
      source_warehouse_id: data.sourceWarehouseId,
      dest_warehouse_id: data.destWarehouseId,
      lines: data.lines.map((line) => ({
        ingredient_id: line.ingredientId,
        lot_no: line.lotNo,
        expiry_date: line.expiryDate,
        requested_qty: line.requestedQty,
        unit: line.unit,
      })),
      notes: data.notes,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: `Đã tạo chuyển kho ${data.documentNo}.`,
      data: { id: res.data.id },
    };
  }

  /** Completes a stock transfer (ship + receive). */
  public async completeStockTransfer(
    transferId: string,
  ): Promise<OperationResult<{ id: string }>> {
    const res = await inventoryApi.completeStockTransfer(transferId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã hoàn tất chuyển kho.",
      data: { id: res.data.id },
    };
  }

  /** Confirms picking from MAIN warehouse (DRAFT -> IN_TRANSIT). */
  public async shipStockTransfer(
    transferId: string,
  ): Promise<OperationResult<{ id: string }>> {
    const res = await inventoryApi.shipStockTransfer(transferId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã xác nhận lấy hàng từ Kho chính (đang chuyển xuống KDS).",
      data: { id: res.data.id },
    };
  }

  /** Confirms receipt at ZONE warehouse (IN_TRANSIT -> RECEIVED). */
  public async receiveStockTransfer(
    transferId: string,
  ): Promise<OperationResult<{ id: string }>> {
    const res = await inventoryApi.receiveStockTransfer(transferId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "KDS đã xác nhận nhận đủ nguyên liệu và cập nhật trạng thái món.",
      data: { id: res.data.id },
    };
  }

  /** Lists stock transfers with optional filters. */
  public async listStockTransfers(params?: {
    branchId?: string;
    transferStatus?: string;
    limit?: number;
    offset?: number;
  }): Promise<OperationResult<readonly unknown[]>> {
    const res = await inventoryApi.listStockTransfers({
      branch_id: params?.branchId,
      transfer_status: params?.transferStatus,
      limit: params?.limit,
      offset: params?.offset,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "", data: res.data };
  }

  /** Gets a stock transfer by ID. */
  public async getStockTransfer(
    transferId: string,
  ): Promise<OperationResult<unknown>> {
    const res = await inventoryApi.getStockTransfer(transferId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return { ok: true, message: "", data: res.data };
  }

  /**
   * Opens or reuses a stocktake session and pulls same-day inbound PO receipts
   * and BOM/waste exports.
   */
  public async pullStocktakeSummary(
    branchId: string,
    existingStocktakeId?: string,
    mode: "all" | "receipts" | "exports" = "all",
  ): Promise<
    OperationResult<{
      readonly stocktakeId: string;
      readonly receipts: readonly {
        readonly ingredientId: string;
        readonly receiptQty: number;
      }[];
      readonly exports: readonly {
        readonly ingredientId: string;
        readonly bomConsumedQty: number;
        readonly wasteQty: number;
        readonly totalExportQty: number;
      }[];
      readonly shrinkageValue: number;
      readonly shrinkageAlertTriggered: boolean;
    }>
  > {
    let stId = existingStocktakeId?.trim() ?? "";
    let baseData: {
      pulled_receipts_json?: readonly Record<string, unknown>[] | null;
      pulled_exports_json?: readonly Record<string, unknown>[] | null;
      shrinkage_value?: number | string | null;
      shrinkage_alert_triggered?: boolean;
    } | null = null;
    if (!stId) {
      const created = await inventoryApi.createStocktake({
        branch_id: branchId,
        summary: "Phiếu chốt kiểm kê cuối ngày (Pull-on-Demand)",
      });
      if (!created.ok) {
        return { ok: false, message: created.error.message };
      }
      stId = created.data.id;
      baseData = created.data;
    }

    const recRes =
      mode === "exports"
        ? null
        : await inventoryApi.pullStocktakeReceipts(stId);
    const expRes =
      mode === "receipts"
        ? null
        : await inventoryApi.pullStocktakeExports(stId);

    if (recRes && !recRes.ok) {
      return { ok: false, message: recRes.error.message };
    }
    if (expRes && !expRes.ok) {
      return { ok: false, message: expRes.error.message };
    }

    const latest = expRes?.ok
      ? expRes.data
      : recRes?.ok
        ? recRes.data
        : baseData;

    const recSource = recRes?.ok
      ? recRes.data.pulled_receipts_json
      : latest?.pulled_receipts_json;
    const expSource = expRes?.ok
      ? expRes.data.pulled_exports_json
      : latest?.pulled_exports_json;

    const recRows = Array.isArray(recSource)
      ? recSource.map((r) => ({
          ingredientId: String(r["ingredient_id"] ?? ""),
          receiptQty: Number(r["receipt_qty"] ?? 0) || 0,
        }))
      : [];
    const expRows = Array.isArray(expSource)
      ? expSource.map((r) => ({
          ingredientId: String(r["ingredient_id"] ?? ""),
          bomConsumedQty: Number(r["bom_consumed_qty"] ?? 0) || 0,
          wasteQty: Number(r["waste_qty"] ?? 0) || 0,
          totalExportQty: Number(r["total_export_qty"] ?? 0) || 0,
        }))
      : [];
    return {
      ok: true,
      message:
        mode === "receipts"
          ? "Đã kéo số lượng Nhập hàng trong ngày."
          : mode === "exports"
            ? "Đã kéo số lượng Xuất bán hàng trong ngày."
            : "Đã kéo số nhập/xuất bán hàng trong ngày.",
      data: {
        stocktakeId: stId,
        receipts: recRows,
        exports: expRows,
        shrinkageValue: Number(latest?.shrinkage_value ?? 0) || 0,
        shrinkageAlertTriggered: Boolean(latest?.shrinkage_alert_triggered),
      },
    };
  }

  /** Resets shrinkage variance to 0 with mandatory audit reason. */
  public async resetStocktakeShrinkage(
    stocktakeId: string,
    reason: string,
  ): Promise<OperationResult<null>> {
    const res = await inventoryApi.resetStocktakeShrinkage(
      stocktakeId,
      reason.trim(),
    );
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã reset khấu hao về 0 và lưu nhật ký Audit Log.",
      data: null,
    };
  }

  /** Lists shrinkage reset audit history for a stocktake. */
  public async listShrinkageAudits(stocktakeId: string) {
    return inventoryApi.listStocktakeShrinkageAudits(stocktakeId);
  }

  /** Fetches monthly combined waste + stocktake VND shrinkage meter summary. */
  public async getMonthlyShrinkageSummary(branchId: string) {
    return inventoryApi.getMonthlyShrinkageSummary(branchId);
  }

  /** Resets branch monthly shrinkage meter (enforces 1 reset/month + audit). */
  public async resetMonthlyShrinkage(
    branchId: string,
    reason: string,
  ): Promise<OperationResult<null>> {
    const res = await inventoryApi.resetMonthlyShrinkage(
      branchId,
      reason.trim(),
    );
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã reset thanh khấu hao tháng về 0 và ghi nhận lịch sử.",
      data: null,
    };
  }

  /** Refreshes two-tier ZONE/MAIN dish availability for active shift. */
  public async refreshShiftAvailability(
    branchId: string,
    syncMenu: boolean = true,
  ) {
    return inventoryApi.refreshAvailability({
      branch_id: branchId,
      sync_menu: syncMenu,
    });
  }

  /** Gets order traceability chain. */
  public async getOrderTraceability(orderId: string): Promise<
    OperationResult<{
      orderId: string;
      traceChain: readonly {
        orderId: string;
        traceType: string;
        ingredientId: string;
        ingredientName: string | null;
        warehouseId: string;
        warehouseName: string | null;
        quantity: number;
        ledgerId: string;
        ledgerCreatedAt: string | null;
        receiptChain: readonly {
          receiptId: string | null;
          receiptDocumentNo: string | null;
          receiptReceivedAt: string | null;
          lotNo: string;
          expiryDate: string | null;
          receivedQty: number;
          unit: string;
          supplierCode: string | null;
          supplierName: string | null;
        }[];
      }[];
    }>
  > {
    const res = await inventoryApi.getOrderTraceability(orderId);
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "",
      data: {
        orderId: res.data.order_id,
        traceChain: res.data.trace_chain.map((item) => ({
          orderId: item.order_id,
          traceType: item.trace_type,
          ingredientId: item.ingredient_id,
          ingredientName: item.ingredient_name,
          warehouseId: item.warehouse_id,
          warehouseName: item.warehouse_name,
          quantity: item.quantity,
          ledgerId: item.ledger_id,
          ledgerCreatedAt: item.ledger_created_at,
          receiptChain: item.receipt_chain.map((r) => ({
            receiptId: r.receipt_id,
            receiptDocumentNo: r.receipt_document_no,
            receiptReceivedAt: r.receipt_received_at,
            lotNo: r.lot_no,
            expiryDate: r.expiry_date,
            receivedQty: r.received_qty,
            unit: r.unit,
            supplierCode: r.supplier_code,
            supplierName: r.supplier_name,
          })),
        })),
      },
    };
  }
}
