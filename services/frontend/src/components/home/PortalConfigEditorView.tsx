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
  type PortalEventItem,
} from "@/src/types/restaurant";

/** Props for full-screen PortalConfigEditorView. */
export interface PortalConfigEditorViewProps {
  /** Current portal configuration. */
  readonly config: PortalConfig;
  /** Returns to customer home preview without saving. */
  readonly onBack: () => void;
  /** Invoked after saving changes. */
  readonly onSaved: () => void;
}

/** Full-screen editor for customer home announcement, banner slides, and events. */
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
  const [events, setEvents] = useState<readonly PortalEventItem[]>(
    config.events,
  );

  /** Updates a single slide by index. */
  function updateSlide(
    idx: number,
    patch: Partial<PortalBannerSlide>,
  ): void {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    );
  }

  /** Appends a new default slide to the carousel list. */
  function addSlide(): void {
    setSlides((prev) => [
      ...prev,
      {
        title: "Chương trình ưu đãi mới",
        subtitle: "Nhập mô tả ngắn cho banner khuyến mãi...",
        badgeText: "Ưu đãi mới",
        imageUrl:
          "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
          "auto=format&fit=crop&w=1600&q=80",
      },
    ]);
  }

  /** Updates a single upcoming event by index. */
  function updateEvent(idx: number, patch: Partial<PortalEventItem>): void {
    setEvents((prev) =>
      prev.map((ev, i) => (i === idx ? { ...ev, ...patch } : ev)),
    );
  }

  /** Appends a new default upcoming event card. */
  function addEvent(): void {
    setEvents((prev) => [
      ...prev,
      {
        id: `EVT-${Date.now()}`,
        title: "Sự kiện trải nghiệm mới",
        scheduleText: "Cuối tuần · 18:00 – 21:00",
        locationText: "Áp dụng toàn hệ thống",
        description: "Mô tả hoạt động trải nghiệm dành cho thực khách.",
        perkText: "Ưu đãi đặc biệt tại bàn",
        imageUrl:
          "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
          "auto=format&fit=crop&w=900&q=80",
      },
    ]);
  }

  /** Validates and persists customer portal configuration. */
  async function handleSave(): Promise<void> {
    const cleanSlides = slides.filter((s) => s.title.trim().length > 0);
    if (cleanSlides.length === 0) {
      toast.error("Cần giữ ít nhất 1 slide Banner có tiêu đề.");
      return;
    }
    const res = await restaurantService.updatePortalConfig({
      slides: cleanSlides,
      events: events.filter((e) => e.title.trim().length > 0),
      announcementActive,
      announcementText: announcementText.trim(),
    });
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    onSaved();
    onBack();
  }

  return (
    <Stack gap="lg">
      <InlineRow justify="between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Quay lại Trang chủ Khách
        </Button>
        <Button size="lg" onClick={handleSave}>
          <CheckCircle2 />
          Lưu thay đổi giao diện Khách
        </Button>
      </InlineRow>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>Dải thông báo nổi bật đầu trang</CardTitle>
            <InlineRow>
              <Label htmlFor="ann-toggle">Hiển thị</Label>
              <Switch
                id="ann-toggle"
                checked={announcementActive}
                onCheckedChange={setAnnouncementActive}
              />
            </InlineRow>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Nhập thông báo ưu đãi hoặc lưu ý gửi Khách..."
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>Banner Carousel</CardTitle>
            <Button variant="outline" size="sm" onClick={addSlide}>
              <Plus />
              Thêm slide
            </Button>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            {slides.map((slide, idx) => (
              <SurfaceBox key={`slide-${idx}`}>
                <Stack gap="md">
                  <InlineRow justify="between">
                    <strong>Slide {idx + 1}</strong>
                    {slides.length > 1 ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setSlides((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 />
                        Xóa slide
                      </Button>
                    ) : null}
                  </InlineRow>
                  <FormTwoColGrid>
                    <Stack gap="xs">
                      <Label>Tiêu đề Banner</Label>
                      <Input
                        value={slide.title}
                        onChange={(e) =>
                          updateSlide(idx, { title: e.target.value })
                        }
                      />
                    </Stack>
                    <Stack gap="xs">
                      <Label>Nhãn nổi bật</Label>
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
                      rows={2}
                      value={slide.subtitle}
                      onChange={(e) =>
                        updateSlide(idx, { subtitle: e.target.value })
                      }
                    />
                  </Stack>
                  <Stack gap="xs">
                    <Label>Đường dẫn ảnh Banner (URL)</Label>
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

      <Card>
        <CardHeader>
          <InlineRow justify="between">
            <CardTitle>Sự kiện &amp; Trải nghiệm sắp tới</CardTitle>
            <Button variant="outline" size="sm" onClick={addEvent}>
              <Plus />
              Thêm sự kiện
            </Button>
          </InlineRow>
        </CardHeader>
        <CardContent>
          <Stack gap="md">
            {events.map((ev, idx) => (
              <SurfaceBox key={ev.id}>
                <Stack gap="md">
                  <InlineRow justify="between">
                    <strong>Sự kiện {idx + 1}</strong>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setEvents((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      <Trash2 />
                      Xóa sự kiện
                    </Button>
                  </InlineRow>
                  <FormTwoColGrid>
                    <Stack gap="xs">
                      <Label>Tên sự kiện</Label>
                      <Input
                        value={ev.title}
                        onChange={(e) =>
                          updateEvent(idx, { title: e.target.value })
                        }
                      />
                    </Stack>
                    <Stack gap="xs">
                      <Label>Lịch diễn ra</Label>
                      <Input
                        value={ev.scheduleText}
                        onChange={(e) =>
                          updateEvent(idx, { scheduleText: e.target.value })
                        }
                      />
                    </Stack>
                    <Stack gap="xs">
                      <Label>Phạm vi áp dụng</Label>
                      <Input
                        value={ev.locationText}
                        onChange={(e) =>
                          updateEvent(idx, { locationText: e.target.value })
                        }
                      />
                    </Stack>
                    <Stack gap="xs">
                      <Label>Ưu đãi đi kèm</Label>
                      <Input
                        value={ev.perkText}
                        onChange={(e) =>
                          updateEvent(idx, { perkText: e.target.value })
                        }
                      />
                    </Stack>
                  </FormTwoColGrid>
                  <Stack gap="xs">
                    <Label>Mô tả sự kiện</Label>
                    <Textarea
                      rows={2}
                      value={ev.description}
                      onChange={(e) =>
                        updateEvent(idx, { description: e.target.value })
                      }
                    />
                  </Stack>
                  <Stack gap="xs">
                    <Label>Đường dẫn ảnh sự kiện (URL)</Label>
                    <Input
                      value={ev.imageUrl}
                      onChange={(e) =>
                        updateEvent(idx, { imageUrl: e.target.value })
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
