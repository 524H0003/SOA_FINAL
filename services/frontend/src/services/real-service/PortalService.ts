/** Customer home storefront portal configuration service. */

import type { OperationResult, PortalConfig } from "@/src/types/restaurant";
import { restaurantApi } from "../api/restaurant";

/** Saves customer home storefront banner and announcement config. */
export class PortalService {
  /** Saves portal config (MARKETING or IT_ADMIN). */
  public async savePortalConfig(
    config: PortalConfig,
  ): Promise<OperationResult<PortalConfig>> {
    const res = await restaurantApi.savePortalConfig({
      slides: config.slides.map((s) => ({
        title: s.title,
        subtitle: s.subtitle,
        badge_text: s.badgeText,
        image_url: s.imageUrl,
      })),
      announcement_active: config.announcementActive,
      announcement_text: config.announcementText,
    });
    if (!res.ok) {
      return {
        ok: false,
        message: res.error.message ?? "Không thể lưu cấu hình Trang chủ.",
      };
    }
    if (!res.data) {
      return { ok: false, message: "Không thể lưu cấu hình Trang chủ." };
    }
    const saved: PortalConfig = {
      slides: res.data.slides.map((s) => ({
        title: s.title,
        subtitle: s.subtitle,
        badgeText: s.badge_text,
        imageUrl: s.image_url,
      })),
      announcementActive: res.data.announcement_active,
      announcementText: res.data.announcement_text,
    };
    return { ok: true, message: "Đã lưu cấu hình Trang chủ.", data: saved };
  }
}
