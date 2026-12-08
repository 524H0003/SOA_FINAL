import type { OrderRecord } from "@/src/types/restaurant";
import { formatTimeShort } from "@/src/utils/formatters";
import { toLocalYmd } from "./reportMatrixHelpers";

/** Consolidated paid bill aggregate for a single dining session. */
export interface ConsolidatedSessionBill {
  readonly key: string;
  readonly tableNumber: string;
  readonly paidIso: string;
  readonly paymentMethod: "PAID_ONLINE" | "PAID_CASH";
  readonly voucherCodes: readonly string[];
  readonly discountAmount: number;
  readonly finalTotal: number;
  readonly tipAmount: number;
}

/** Formats `YYYY-MM-DD` string into `DD/MM/YYYY`. */
export function formatDisplayYmd(ymd: string): string {
  return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;
}

/** Formats ISO timestamp into concise local `DD/MM/YYYY · HH:mm`. */
export function formatPaidDateTime(iso: string): string {
  const local = toLocalYmd(new Date(iso));
  return `${formatDisplayYmd(local)} · ${formatTimeShort(iso)}`;
}

function escapeCsv(value: string | number): string {
  const raw = String(value);
  return `"${raw.replaceAll('"', '""')}"`;
}

/** Order record alias used for revenue report exports. */
export type RevenueRangeOrderFilter = OrderRecord;

/** Exports consolidated revenue bills to a UTF-8 BOM CSV ledger file. */
export function downloadRevenueCsv(
  bills: readonly ConsolidatedSessionBill[],
  fromDate: string,
  toDate: string,
  totals: {
    readonly total: number;
    readonly online: number;
    readonly cash: number;
    readonly tips: number;
  },
): void {
  const rows: string[] = [
    [escapeCsv("BÁO CÁO DOANH THU BÁN HÀNG")].join(","),
    [
      escapeCsv(
        `Kỳ đối soát: ${formatDisplayYmd(fromDate)} - ${formatDisplayYmd(toDate)}`,
      ),
    ].join(","),
    [escapeCsv("Tổng doanh thu món ăn (VND)"), escapeCsv(totals.total)].join(
      ",",
    ),
    [escapeCsv("Chuyển khoản Online (VND)"), escapeCsv(totals.online)].join(
      ",",
    ),
    [escapeCsv("Tiền mặt (VND)"), escapeCsv(totals.cash)].join(","),
    [escapeCsv("Tổng tiền tip (VND)"), escapeCsv(totals.tips)].join(","),
    "",
    [
      escapeCsv("STT"),
      escapeCsv("Thời gian thanh toán"),
      escapeCsv("Bàn"),
      escapeCsv("Hình thức thanh toán"),
      escapeCsv("Mã ưu đãi"),
      escapeCsv("Giảm giá (VND)"),
      escapeCsv("Thực thu món ăn (VND)"),
      escapeCsv("Tip (VND)"),
    ].join(","),
  ];

  bills.forEach((bill, idx) => {
    rows.push(
      [
        escapeCsv(idx + 1),
        escapeCsv(formatPaidDateTime(bill.paidIso)),
        escapeCsv(bill.tableNumber ? `Bàn ${bill.tableNumber}` : "—"),
        escapeCsv(
          bill.paymentMethod === "PAID_ONLINE" ? "Chuyển khoản" : "Tiền mặt",
        ),
        escapeCsv(bill.voucherCodes.join(", ") || "—"),
        escapeCsv(bill.discountAmount),
        escapeCsv(bill.finalTotal),
        escapeCsv(bill.tipAmount),
      ].join(","),
    );
  });

  rows.push(
    [
      escapeCsv(""),
      escapeCsv("TỔNG CỘNG"),
      escapeCsv(""),
      escapeCsv(""),
      escapeCsv(""),
      escapeCsv(bills.reduce((s, b) => s + b.discountAmount, 0)),
      escapeCsv(bills.reduce((s, b) => s + b.finalTotal, 0)),
      escapeCsv(bills.reduce((s, b) => s + b.tipAmount, 0)),
    ].join(","),
  );

  const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bao-cao-doanh-thu-${fromDate}_${toDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
