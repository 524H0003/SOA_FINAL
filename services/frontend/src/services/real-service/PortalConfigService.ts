/**
 * Real Restaurant Service - customer home storefront config backed by
 * restaurant-service `/api/v1/portal-config`.
 */

import type { PortalConfig } from "@/src/types/restaurant";
import { restaurantApi, type ApiPortalConfig } from "../api/restaurant";
import type { OperationResult } from "./types";

/** Converts API snake_case portal config into the camelCase UI model. */
export function convertApiPortalConfig(api: ApiPortalConfig): PortalConfig {
  return {
    slides: api.slides.map((s) => ({
      title: s.title,
      subtitle: s.subtitle,
      badgeText: s.badge_text,
      imageUrl: s.image_url,
    })),
    events: api.events.map((e) => ({
      id: e.id,
      title: e.title,
      scheduleText: e.schedule_text,
      locationText: e.location_text,
      description: e.description,
      perkText: e.perk_text,
      imageUrl: e.image_url,
    })),
    announcementActive: api.announcement_active,
    announcementText: api.announcement_text,
  };
}

/** Storefront portal config persistence service. */
export class PortalConfigService {
  /** Loads the saved portal config, or undefined when never customized. */
  public async load(): Promise<PortalConfig | undefined> {
    const res = await restaurantApi.getPortalConfig();
    if (!res.ok || res.data === null || res.data === undefined) {
      return undefined;
    }
    return convertApiPortalConfig(res.data);
  }

  /** Saves the storefront config (MENU_MANAGE). */
  public async save(
    payload: PortalConfig,
  ): Promise<OperationResult<PortalConfig>> {
    const res = await restaurantApi.savePortalConfig({
      slides: payload.slides.map((s) => ({
        title: s.title,
        subtitle: s.subtitle,
        badge_text: s.badgeText,
        image_url: s.imageUrl,
      })),
      events: payload.events.map((e) => ({
        id: e.id,
        title: e.title,
        schedule_text: e.scheduleText,
        location_text: e.locationText,
        description: e.description,
        perk_text: e.perkText,
        image_url: e.imageUrl,
      })),
      announcement_active: payload.announcementActive,
      announcement_text: payload.announcementText,
    });
    if (!res.ok) {
      return { ok: false, message: res.error.message };
    }
    return {
      ok: true,
      message: "Đã lưu cấu hình trang chủ khách hàng.",
      data: convertApiPortalConfig(res.data),
    };
  }
}
