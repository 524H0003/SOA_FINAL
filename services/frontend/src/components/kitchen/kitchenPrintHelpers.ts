import {
  formatDateTimeVn,
  formatDateVn,
} from "@/src/components/inventory/inventoryHelpers";
import type { LabelTemplateConfig } from "@/src/types/restaurant";
import type { PreviewLabelDraft } from "./KitchenShelfLifeModals";

/**
 * Generates a single sticker HTML page for thermal printing.
 *
 * @param lbl - The label draft to print.
 * @param activeConfig - The active label template configuration.
 * @returns HTML string for one sticker page.
 */
export function generateStickerHtml(
  lbl: PreviewLabelDraft,
  activeConfig: LabelTemplateConfig,
): string {
  const badge = lbl.kind === "RAW" ? "NVL KHUI" : "BTP SƠ CHẾ";
  const primaryRow =
    lbl.kind === "RAW"
      ? `<div class="row"><span class="lbl">HSD gốc (NCC):</span><span class="val">${
          lbl.primaryExpiryDate
            ? formatDateVn(lbl.primaryExpiryDate)
            : "Chưa cập nhật"
        }</span></div>`
      : "";
  return `
    <div class="page">
      <div class="sticker">
        <div class="top">
          <span class="brand">${activeConfig.headerTitle}</span>
          <span class="badge">${badge}</span>
        </div>
        <div class="title">${lbl.itemName}</div>
        <div class="divider"></div>
        <div class="row">
          <span class="lbl">Mở / Làm:</span>
          <span class="val">${formatDateTimeVn(lbl.startedAt)}</span>
        </div>
        ${primaryRow}
        <div class="row hsd-row">
          <span class="lbl">HẠN SỬ DỤNG:</span>
          <span class="hsd">${formatDateTimeVn(lbl.effectiveExpiryAt)}</span>
        </div>
        <div class="row">
          <span class="lbl">Bảo quản:</span>
          <span class="temp">${lbl.storageCondition}</span>
        </div>
      </div>
    </div>`;
}

/**
 * Generates the complete HTML document for thermal label printing.
 *
 * @param drafts - Array of label drafts to print.
 * @param printCounts - Map of label IDs to print quantities.
 * @param activeConfig - The active label template configuration.
 * @returns Complete HTML document string.
 */
export function generatePrintHtml(
  drafts: readonly PreviewLabelDraft[],
  printCounts: Map<string, number>,
  activeConfig: LabelTemplateConfig,
): string {
  const pages: string[] = [];
  for (const lbl of drafts) {
    const qty = printCounts.get(lbl.id) ?? 1;
    const cardHtml = generateStickerHtml(lbl, activeConfig);
    for (let i = 0; i < qty; i += 1) {
      pages.push(cardHtml);
    }
  }

  return (
    `<!doctype html><html><head><meta charset="utf-8"><title>In tem Date</title><style>` +
    `@page { margin: 0; }` +
    `* { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; }` +
    `html, body { margin: 0; padding: 0; background: #fff; color: #111; }` +
    `.page { width: 100vw; height: 100vh; display: flex; ` +
    `align-items: center; justify-content: center; ` +
    `page-break-after: always; }` +
    `.page:last-child { page-break-after: auto; }` +
    `.sticker { width: 120mm; padding: 10mm; border: 2px dashed #222; ` +
    `border-radius: 14px; }` +
    `.top { display: flex; align-items: center; ` +
    `justify-content: space-between; gap: 8px; margin-bottom: 10px; }` +
    `.brand { font-size: 10pt; font-weight: 700; ` +
    `letter-spacing: 0.06em; color: #555; text-transform: uppercase; }` +
    `.badge { font-size: 9pt; font-weight: 700; padding: 3px 10px; ` +
    `border: 1.5px solid #222; border-radius: 999px; }` +
    `.title { font-size: 20pt; font-weight: 800; ` +
    `margin: 6px 0 12px; line-height: 1.2; }` +
    `.divider { border-top: 1.5px solid #ddd; margin: 10px 0 12px; }` +
    `.row { display: flex; justify-content: space-between; ` +
    `align-items: center; margin: 7px 0; font-size: 12pt; }` +
    `.lbl { color: #555; font-weight: 600; }` +
    `.val { font-weight: 700; }` +
    `.hsd-row { margin: 12px 0; padding: 8px 10px; ` +
    `background: #fff1f2; border-radius: 8px; }` +
    `.hsd { font-size: 15pt; font-weight: 800; color: #dc2626; }` +
    `.temp { font-weight: 800; padding: 2px 10px; ` +
    `background: #f3f4f6; border-radius: 999px; }` +
    `</style></head><body>${pages.join("")}</body></html>`
  );
}

/**
 * Prints the generated HTML via an invisible iframe.
 *
 * @param html - The complete HTML document to print.
 */
export function printViaIframe(html: string): void {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 150);
  }
}
