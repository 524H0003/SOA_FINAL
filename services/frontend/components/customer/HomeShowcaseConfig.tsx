import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  GridLayout,
  InlineRow,
  Stack,
  SurfaceBox,
  type UpcomingEventItem,
} from "@/components/layout/LayoutPrimitives";

/** Visual preset option for hero banner customizer. */
export interface BannerPreset {
  /** Descriptive Vietnamese preset title. */
  readonly name: string;
  /** High-resolution image asset URL. */
  readonly url: string;
}

/** Curated hotpot culinary background presets for vivid banner customizer. */
export const BANNER_PRESETS: readonly BannerPreset[] = [
  {
    name: "Lẩu Tứ Xuyên Cay Tê Hoàng Kim",
    url:
      "https://images.unsplash.com/photo-1547928576-a4a33237cbc3?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Lẩu Nấm Dưỡng Sinh Thượng Hạng",
    url:
      "https://images.unsplash.com/photo-1569058242252-623df46b5025?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Lẩu Thái Tom Yum Hải Sản",
    url:
      "https://images.unsplash.com/photo-1559847844-5315695dadae?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
  {
    name: "Bò Wagyu & Nước Lẩu Collagen",
    url:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?" +
      "auto=format&fit=crop&w=1600&q=80",
  },
];

/** Curated upcoming in-restaurant events inviting guests to dine in person. */
export const UPCOMING_EVENTS: readonly UpcomingEventItem[] = [
  {
    id: "EVT-ACOUSTIC",
    title: "Đêm nhạc Acoustic & Múa mì trực tiếp",
    scheduleText: "Thứ 6 – Chủ Nhật · 19:00 – 21:30",
    locationText: "Áp dụng toàn hệ thống",
    description:
      "Thưởng thức giai điệu Acoustic ấm cúng kết hợp màn biểu diễn " +
      "múa mì thủ công ngay tại bàn tiệc lẩu cuối tuần.",
    perkText: "Tặng 1 phần Mì Trứng Tươi múa tay cho bàn từ 4 khách",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?" +
      "auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "EVT-BIRTHDAY",
    title: "Ưu đãi Sinh nhật — Tặng Nồi Lẩu 2 Ngăn",
    scheduleText: "Trong tuần lễ sinh nhật",
    locationText: "Khách dùng bữa tại nhà hàng",
    description:
      "Kỷ niệm ngày đặc biệt bên gia đình và bạn bè với không gian bàn " +
      "tiệc trang trí tinh tế cùng nghi thức chúc mừng ấm áp.",
    perkText: "Miễn phí 1 Nồi Lẩu trị giá 199.000 đ & gói trang trí bàn",
    imageUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?" +
      "auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "EVT-HAPPYHOUR",
    title: "Happy Hour Trưa — Buffet Rau Nấm 0đ",
    scheduleText: "Thứ 2 – Thứ 6 · 11:00 – 14:00",
    locationText: "Khung giờ vàng bữa trưa",
    description:
      "Bữa trưa thanh nhẹ, giàu dinh dưỡng với quầy rau cải thảo, nấm " +
      "kim châm và nấm đùi gà tươi nhập mới mỗi sáng.",
    perkText: "Tặng Mẹt Rau & Nấm không giới hạn khi gọi từ 2 đĩa thịt",
    imageUrl:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?" +
      "auto=format&fit=crop&w=900&q=80",
  },
];

/** Props for HomeBannerCustomizerDialog. */
export interface HomeBannerCustomizerDialogProps {
  /** Controls dialog visibility. */
  readonly open: boolean;
  /** Open state toggle handler. */
  readonly onOpenChange: (open: boolean) => void;
  /** Currently active banner image URL. */
  readonly bannerImg: string;
  /** Custom URL draft text. */
  readonly customUrl: string;
  /** Updates custom URL text. */
  readonly onCustomUrlChange: (val: string) => void;
  /** Applies custom URL to banner. */
  readonly onApplyCustomUrl: () => void;
  /** Selects a curated preset banner image. */
  readonly onSelectPreset: (preset: BannerPreset) => void;
  /** Resets banner image back to default preset. */
  readonly onResetDefault: () => void;
}

/** Dialog allowing Marketing/IT staff to customize customer homepage banner. */
export function HomeBannerCustomizerDialog({
  open,
  onOpenChange,
  bannerImg,
  customUrl,
  onCustomUrlChange,
  onApplyCustomUrl,
  onSelectPreset,
  onResetDefault,
}: HomeBannerCustomizerDialogProps): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cấu hình Ảnh bìa Quảng cáo & Banner</DialogTitle>
          <DialogDescription>
            Quản lý trưởng hoặc Marketing/IT cập nhật liên kết hình ảnh chiến
            dịch hoặc chọn từ bộ sưu tập chuẩn của chuỗi.
          </DialogDescription>
        </DialogHeader>

        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="custom-bg-input">
              Liên kết ảnh bìa chiến dịch (URL ảnh từ CDN / IT):
            </Label>
            <InlineRow>
              <Input
                id="custom-bg-input"
                placeholder="Dán đường dẫn ảnh banner..."
                value={customUrl}
                onChange={(e) => onCustomUrlChange(e.target.value)}
              />
              <Button
                disabled={customUrl.trim().length === 0}
                onClick={onApplyCustomUrl}
              >
                Áp dụng URL
              </Button>
            </InlineRow>
          </Stack>

          <Stack gap="xs">
            <Label>Hoặc chọn nhanh từ bộ sưu tập ảnh chuẩn:</Label>
            <GridLayout cols={2}>
              {BANNER_PRESETS.map((preset) => (
                <SurfaceBox key={preset.name}>
                  <Stack gap="xs">
                    <strong>{preset.name}</strong>
                    <Button
                      size="xs"
                      variant={bannerImg === preset.url ? "default" : "outline"}
                      onClick={() => onSelectPreset(preset)}
                    >
                      {bannerImg === preset.url ? "Đang dùng" : "Chọn ảnh"}
                    </Button>
                  </Stack>
                </SurfaceBox>
              ))}
            </GridLayout>
          </Stack>
        </Stack>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onResetDefault}>
            Đặt lại mặc định
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
