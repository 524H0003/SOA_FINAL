import type { Ingredient, Supplier } from "@/src/types/restaurant";

/**
 * Formats canonical hours cleanly in Vietnamese (e.g. "3 tháng", "3 ngày", "24
 * giờ").
 */
export function formatShelfLifeDuration(hours: number): string {
  if (hours >= 720 && hours % 720 === 0) return `${hours / 720} tháng`;
  if (hours >= 48 && hours % 24 === 0) return `${hours / 24} ngày`;
  return `${hours} giờ`;
}

/** Formats ingredient UUID into a concise NVL code. */
export function formatNvlCode(id: string): string {
  const clean = id
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase();
  return clean ? `NVL-${clean}` : "NVL-000";
}

/** Formats prep template UUID into a default BTP code. */
export function formatDefaultBtpCode(id: string): string {
  const clean = id
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase();
  return clean ? `BTP-${clean}` : "BTP-000";
}

/** Normalizes ingredient unit strictly to PAK or KG. */
export function normalizeNvlUnit(unit: string): "PAK" | "KG" {
  return unit.trim().toUpperCase() === "KG" ? "KG" : "PAK";
}

/**
 * Resolves supplier code & name from supplier catalog or ingredient
 * supplierRef.
 */
export function resolveSupplierInfo(
  ing: Ingredient,
  suppliers: readonly Supplier[],
): { code: string; name: string } {
  const ref = ing.supplierRef?.trim();
  if (ref) {
    const matched = suppliers.find(
      (s) =>
        s.id === ref ||
        s.contractCode.toLowerCase() === ref.toLowerCase() ||
        s.name.toLowerCase() === ref.toLowerCase(),
    );
    if (matched) {
      return { code: matched.contractCode, name: matched.name };
    }
    return { code: "—", name: ref };
  }
  return { code: "—", name: "Chưa gán NCC" };
}

/**
 * Extracts the direct image URL when a user pastes a Google Images redirect
 * link (`google.com/imgres?...&imgurl=...`), otherwise returns the trimmed
 * URL.
 */
export function normalizeImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.hostname.includes("google.") &&
      parsed.pathname.includes("imgres")
    ) {
      const direct = parsed.searchParams.get("imgurl");
      if (direct) return direct.trim();
    }
  } catch {
    // Keep raw string (e.g. data:image/... or relative path)
  }
  return trimmed;
}

/**
 * Compresses a local image File via canvas into a compact JPEG Data URL
 * (~60-100KB).
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDim = 800,
  quality = 0.8,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không thể đọc tệp hình ảnh."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Tệp không phải hình ảnh hợp lệ."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Supported shelf-life duration display/input units. */
export type ShelfLifeTimeUnit = "HOUR" | "DAY" | "MONTH";

/** Converts a shelf-life value with unit to total hours. */
export function toHours(val: number, unit: ShelfLifeTimeUnit): number {
  if (unit === "MONTH") return Math.round(val * 30 * 24);
  if (unit === "DAY") return Math.round(val * 24);
  return Math.round(val);
}

/** Converts total hours to the largest appropriate unit. */
export function fromHours(hours: number): {
  value: string;
  unit: ShelfLifeTimeUnit;
} {
  if (hours >= 720 && hours % 720 === 0) {
    return { value: String(hours / 720), unit: "MONTH" };
  }
  if (hours >= 48 && hours % 24 === 0) {
    return { value: String(hours / 24), unit: "DAY" };
  }
  return { value: String(hours), unit: "HOUR" };
}

/** Normalizes a storage temperature string. */
export function normalizeStorageTemp(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[°º]?\s*[cC]$/, "")
    .trim();
  return cleaned ? `${cleaned}°C` : "0–5°C";
}

/** Strips trailing degree C suffix for editing. */
export function stripStorageTempUnit(val?: string): string {
  if (!val) return "";
  return val
    .trim()
    .replace(/[°º]?\s*[cC]$/, "")
    .trim();
}
