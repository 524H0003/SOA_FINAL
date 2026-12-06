import { ArrowLeft, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  FormTwoColGrid,
  InlineRow,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import { toast } from "@/src/components/layout/PillToaster";
import { restaurantService } from "@/src/services/RealRestaurantService";
import {
  type PortalBannerSlide,
  type PortalConfig,
} from "@/src/types/restaurant";

const FALLBACK_BANNER_URL =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='1400' height='520' viewBox='0 0 1400 520'>" +
      "<defs><linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>" +
      "<stop offset='0%' stop-color='#7f1d1d'/><stop offset='55%' stop-color='#b91c1c'/>" +
      "<stop offset='100%' stop-color='#ea580c'/></linearGradient></defs>" +
      "<rect width='1400' height='520' fill='url(#bg)'/>" +
      "<circle cx='1120' cy='260' r='175' fill='rgba(255,255,255,0.12)'/>" +
      "<circle cx='1120' cy='260' r='130' fill='rgba(255,255,255,0.18)'/>" +
      "<circle cx='1120' cy='260' r='88' fill='rgba(255,255,255,0.22)'/>" +
      "</svg>",
  );

/** Props for PortalConfigEditorView. */
export interface PortalConfigEditorViewProps {
  /** Current portal configuration. */
  readonly config: PortalConfig;
  /** Returns to customer home preview without saving. */
  readonly onBack: () => void;
  /** Invoked after saving changes. */
  readonly onSaved: () => Promise<void> | void;
}

/**
 * Editor for customer home announcement and hero banner slides (MARKETING /
 * IT_ADMIN).
 */
export function PortalConfigEditorView({
  config,
  onBack,
  onSaved,
}: PortalConfigEditorViewProps): React.JSX.Element {
  const [announcementActive, setAnnouncementActive] = useState<boolean>(
    config.announcementActive,
  );
  const [announcementText, setAnnouncementText] = useState<string>(
    config.announcementText,
  );
  const [slides, setSlides] = useState<readonly PortalBannerSlide[]>(
    config.slides,
  );
  const [saving, setSaving] = useState<boolean>(false);

  function updateSlide(idx: number, patch: Partial<PortalBannerSlide>): void {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    );
  }

  function addSlide(): void {
    setSlides((prev) => [
      ...prev,
      {
        title: "Ưu đãi lẩu mới tại bàn",
        subtitle: "Đặt món nhanh qua QR, nhận ưu đãi trực tiếp tại giỏ hàng.",
        badgeText: "Ưu đãi mới",
        imageUrl: FALLBACK_BANNER_URL,
      },
    ]);
  }

  async function handleSave(): Promise<void> {
    if (slides.length === 0) {
      toast.error("Cần ít nhất 1 banner hiển thị trên Trang chủ.");
      return;
    }
    setSaving(true);
    const result = await restaurantService.savePortalConfig({
      slides,
      announcementActive,
      announcementText: announcementText.trim(),
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    await onSaved();
    onBack();
  }

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Quay lại xem Trang chủ
        </Button>
        <Button onClick={() => void handleSave()} disabled={saving}>
          <CheckCircle2 />
          {saving ? "Đang lưu..." : "Lưu giao diện Trang chủ"}
        </Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <CardTitle>Thanh thông báo đầu trang</CardTitle>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            <InlineRow justify="between">
              <Label htmlFor="portal-announcement-switch">
                Hiển thị thanh thông báo nổi cho khách hàng
              </Label>
              <Switch
                id="portal-announcement-switch"
                checked={announcementActive}
                onCheckedChange={setAnnouncementActive}
              />
            </InlineRow>
            <Textarea
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              placeholder="Ví dụ: Giảm 20% toàn bộ nước lẩu từ 11:00 - 14:00 thứ 2 đến thứ 6."
              rows={2}
            />
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>Hero Banner Trang chủ ({slides.length})</CardTitle>
            <Button variant="outline" size="sm" onClick={addSlide}>
              <Plus />
              Thêm Banner
            </Button>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            {slides.map((slide, idx) => (
              <SurfaceBox key={idx}>
                <Stack gap="md">
                  <InlineRow justify="between">
                    <strong>Banner #{idx + 1}</strong>
                    {slides.length > 1 ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setSlides((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 />
                        Xóa
                      </Button>
                    ) : null}
                  </InlineRow>
                  <FormTwoColGrid>
                    <Stack gap="xs">
                      <Label>Tiêu đề chính</Label>
                      <Input
                        value={slide.title}
                        onChange={(e) =>
                          updateSlide(idx, { title: e.target.value })
                        }
                      />
                    </Stack>
                    <Stack gap="xs">
                      <Label>Nhãn nổi bật (Badge)</Label>
                      <Input
                        value={slide.badgeText}
                        onChange={(e) =>
                          updateSlide(idx, { badgeText: e.target.value })
                        }
                      />
                    </Stack>
                  </FormTwoColGrid>
                  <Stack gap="xs">
                    <Label>Mô tả ngắn</Label>
                    <Textarea
                      value={slide.subtitle}
                      onChange={(e) =>
                        updateSlide(idx, { subtitle: e.target.value })
                      }
                      rows={2}
                    />
                  </Stack>
                  <Stack gap="xs">
                    <Label>Đường dẫn ảnh Banner (URL hoặc Data URI)</Label>
                    <Input
                      value={slide.imageUrl}
                      onChange={(e) =>
                        updateSlide(idx, { imageUrl: e.target.value })
                      }
                    />
                  </Stack>
                </Stack>
              </SurfaceBox>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
