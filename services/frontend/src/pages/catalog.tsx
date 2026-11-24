import { Edit3, Plus } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackofficeLayout } from "@/src/components/layout/BackofficeLayout";
import {
  CenteredCell,
  CenteredFormDialog,
  DishImagePickerBox,
  DishThumbnailCell,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  PageContainer,
  SearchField,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/MockRestaurantService";
import {
  type KitchenStation,
  type MenuItem,
  PERMISSIONS,
} from "@/src/types/restaurant";
import {
  formatVnd,
  getStationLabel,
  hasBitPermission,
} from "@/src/utils/formatters";

const STANDARD_CATEGORIES: readonly string[] = [
  "Nước lẩu",
  "Thịt nhúng",
  "Hải sản",
  "Viên thả lẩu",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ uống",
];

/** Dish promotional badge option or NONE. */
type DishBadgeChoice = "NONE" | "HOT" | "NEW" | "BEST_SELLER";

/** Safely converts string into KitchenStation without type assertions. */
function parseStation(val: string | null): KitchenStation {
  if (val === "HOT_POT" || val === "COLD_PREP" || val === "BAR") {
    return val;
  }
  return "COLD_PREP";
}

/** Safely converts select string into DishBadgeChoice. */
function parseBadgeChoice(val: string | null): DishBadgeChoice {
  if (val === "HOT" || val === "NEW" || val === "BEST_SELLER") {
    return val;
  }
  return "NONE";
}

/** Returns Vietnamese label for dish merchandising badge. */
function getBadgeText(badge: DishBadgeChoice): string {
  switch (badge) {
    case "HOT":
      return "Nổi bật";
    case "NEW":
      return "Món mới";
    case "BEST_SELLER":
      return "Bán chạy";
    case "NONE":
      return "Không gắn nhãn";
  }
}

/**
 * Branch and Menu management page: Branch Managers toggle instant ON/OFF item
 * availability, while System Admins create/edit dishes, photos, prices, and
 * branches.
 */
function CatalogPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const canEditCatalog =
    currentUser.role === "ADMIN" ||
    hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE);

  const [dishQuery, setDishQuery] = useState<string>("");
  const [dishModalOpen, setDishModalOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [dishName, setDishName] = useState<string>("");
  const [dishCat, setDishCat] = useState<string>("Thịt nhúng");
  const [dishStation, setDishStation] = useState<KitchenStation>("COLD_PREP");
  const [dishPrice, setDishPrice] = useState<string>("");
  const [dishDesc, setDishDesc] = useState<string>("");
  const [dishImageUrl, setDishImageUrl] = useState<string>("");
  const [dishBadge, setDishBadge] = useState<DishBadgeChoice>("NONE");
  const [dishErrors, setDishErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  /** Opens centered modal to create a new dish or edit an existing one. */
  function openDishEditor(dish?: MenuItem): void {
    if (!canEditCatalog) {
      return;
    }
    setDishErrors(new Map<string, string>());
    if (dish) {
      setEditingId(dish.id);
      setDishName(dish.name);
      setDishCat(dish.category);
      setDishStation(dish.station);
      setDishPrice(String(dish.price));
      setDishDesc(dish.description);
      setDishImageUrl(dish.imageUrl ?? "");
      setDishBadge(dish.badge ?? "NONE");
    } else {
      setEditingId(undefined);
      setDishName("");
      setDishCat("Thịt nhúng");
      setDishStation("COLD_PREP");
      setDishPrice("");
      setDishDesc("");
      setDishImageUrl("");
      setDishBadge("NONE");
    }
    setDishModalOpen(true);
  }

  /** Validates inline fields and saves menu dish details back to store. */
  function handleSaveDish(): void {
    const errs = new Map<string, string>();
    const priceNum = Number(dishPrice);
    if (dishName.trim().length === 0) {
      errs.set("name", "Vui lòng nhập tên món ăn.");
    }
    if (
      dishPrice.trim().length === 0 ||
      Number.isNaN(priceNum) ||
      priceNum < 0
    ) {
      errs.set("price", "Vui lòng nhập giá niêm yết hợp lệ (>= 0).");
    }
    if (errs.size > 0) {
      setDishErrors(errs);
      return;
    }
    const res = restaurantService.upsertMenuItem({
      id: editingId,
      name: dishName,
      category: dishCat,
      station: dishStation,
      price: priceNum,
      description: dishDesc,
      imageUrl: dishImageUrl,
      badge: dishBadge === "NONE" ? undefined : dishBadge,
    });
    if (!res.ok) {
      setDishErrors(new Map([["name", res.message]]));
      return;
    }
    setDishModalOpen(false);
    refreshState();
  }

  const filteredMenu = state.menuItems.filter((m) => {
    const q = dishQuery.trim().toLowerCase();
    return q.length === 0 || m.name.toLowerCase().includes(q);
  });

  const categoryChoices = STANDARD_CATEGORIES.includes(dishCat)
    ? STANDARD_CATEGORIES
    : [...STANDARD_CATEGORIES, dishCat];

  return (
    <BackofficeLayout
      sectionTitle="Thực đơn món ăn"
      requiredBit={PERMISSIONS.MENU_MANAGE}
    >
      <PageContainer>
        <Card>
                  <CardHeader>
                    <InlineRow justify="between">
                      <Stack gap="xs">
                        <CardTitle>
                          Danh sách Món ăn ({filteredMenu.length})
                        </CardTitle>
                        <CardDescription>
                          {canEditCatalog
                            ? "Quản trị có thể thêm món mới, cập nhật ảnh, " +
                              "giá bán hoặc bật/tắt món."
                            : "Quản lý chi nhánh chỉ được Bật / Tắt nhanh " +
                              "trạng thái đang bán hoặc tạm hết."}
                        </CardDescription>
                      </Stack>
                      <InlineRow>
                        <SearchField
                          placeholder="Tìm món ăn..."
                          value={dishQuery}
                          onChange={setDishQuery}
                        />
                        {canEditCatalog ? (
                          <Button onClick={() => openDishEditor()}>
                            <Plus />
                            Thêm món mới
                          </Button>
                        ) : null}
                      </InlineRow>
                    </InlineRow>
                  </CardHeader>
                  <CardContent>
                    <LargeTableBox>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Món ăn</TableHead>
                            <TableHead>
                              <CenteredCell>Danh mục</CenteredCell>
                            </TableHead>
                            <TableHead>Trạm bếp</TableHead>
                            <TableHead>
                              <CenteredCell>Giá niêm yết</CenteredCell>
                            </TableHead>
                            <TableHead>
                              <CenteredCell>Nhãn</CenteredCell>
                            </TableHead>
                            <TableHead>
                              <CenteredCell>Đang bán</CenteredCell>
                            </TableHead>
                            {canEditCatalog ? (
                              <TableHead>
                                <CenteredCell>Chỉnh sửa</CenteredCell>
                              </TableHead>
                            ) : null}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredMenu.map((dish) => (
                            <TableRow key={dish.id}>
                              <TableCell>
                                <DishThumbnailCell
                                  imageUrl={dish.imageUrl}
                                  name={dish.name}
                                />
                              </TableCell>
                              <TableCell>
                                <CenteredCell>
                                  <Badge variant="outline">
                                    {dish.category}
                                  </Badge>
                                </CenteredCell>
                              </TableCell>
                              <TableCell>
                                {getStationLabel(dish.station)}
                              </TableCell>
                              <TableCell>
                                <CenteredCell>
                                  <MetricValue>
                                    {formatVnd(dish.price)}
                                  </MetricValue>
                                </CenteredCell>
                              </TableCell>
                              <TableCell>
                                <CenteredCell>
                                  {dish.badge ? (
                                    <Badge variant="secondary">
                                      {getBadgeText(dish.badge)}
                                    </Badge>
                                  ) : (
                                    "—"
                                  )}
                                </CenteredCell>
                              </TableCell>
                              <TableCell>
                                <CenteredCell>
                                  <Switch
                                    checked={dish.isAvailable}
                                    onCheckedChange={() => {
                                      restaurantService.toggleMenuItemAvailability(
                                        dish.id,
                                      );
                                      refreshState();
                                    }}
                                    aria-label={`Bật tắt ${dish.name}`}
                                  />
                                </CenteredCell>
                              </TableCell>
                              {canEditCatalog ? (
                                <TableCell>
                                  <CenteredCell>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openDishEditor(dish)}
                                    >
                                      <Edit3 />
                                      Sửa
                                    </Button>
                                  </CenteredCell>
                                </TableCell>
                              ) : null}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </LargeTableBox>
                  </CardContent>
                </Card>
      </PageContainer>

      <CenteredFormDialog
        open={dishModalOpen}
        onOpenChange={setDishModalOpen}
        size="lg"
        title={editingId ? "Chỉnh sửa món ăn" : "Thêm món lẩu mới"}
        description={
          "Cập nhật thông tin và hình ảnh món ăn để hiển thị trên Menu QR " +
          "và POS."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setDishModalOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveDish}>Lưu thông tin món</Button>
          </>
        }
      >
        <Stack gap="md">
          <Stack gap="xs">
            <Label htmlFor="dish-name">Tên món ăn</Label>
            <Input
              id="dish-name"
              aria-invalid={Boolean(dishErrors.get("name"))}
              placeholder="Nhập tên món ăn..."
              value={dishName}
              onChange={(e) => {
                setDishName(e.target.value);
                setDishErrors((prev) => {
                  const next = new Map(prev);
                  next.delete("name");
                  return next;
                });
              }}
            />
            <FormFieldError message={dishErrors.get("name")} />
          </Stack>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="dish-cat">Danh mục món</Label>
              <FullWidthSelectBox>
                <Select
                  value={dishCat}
                  onValueChange={(v) => {
                    if (v !== null) {
                      setDishCat(v);
                    }
                  }}
                >
                  <SelectTrigger id="dish-cat">
                    <SelectValue>{dishCat}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categoryChoices.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>

            <Stack gap="xs">
              <Label>Trạm chế biến</Label>
              <FullWidthSelectBox>
                <Select
                  value={dishStation}
                  onValueChange={(v) => setDishStation(parseStation(v))}
                >
                  <SelectTrigger>
                    <SelectValue>{getStationLabel(dishStation)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOT_POT">
                      Bếp Nóng (Nước lẩu)
                    </SelectItem>
                    <SelectItem value="COLD_PREP">
                      Bếp Lạnh (Thịt & Hải sản)
                    </SelectItem>
                    <SelectItem value="BAR">Quầy Bar & Đồ uống</SelectItem>
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="dish-price">Giá niêm yết (VND)</Label>
              <Input
                id="dish-price"
                type="number"
                step="1000"
                min="0"
                aria-invalid={Boolean(dishErrors.get("price"))}
                placeholder="Nhập giá bán..."
                value={dishPrice}
                onChange={(e) => {
                  setDishPrice(e.target.value);
                  setDishErrors((prev) => {
                    const next = new Map(prev);
                    next.delete("price");
                    return next;
                  });
                }}
              />
              <FormFieldError message={dishErrors.get("price")} />
            </Stack>

            <Stack gap="xs">
              <Label htmlFor="dish-desc">Mô tả ngắn</Label>
              <Input
                id="dish-desc"
                placeholder="Nhập mô tả món ăn..."
                value={dishDesc}
                onChange={(e) => setDishDesc(e.target.value)}
              />
            </Stack>
          </FormTwoColGrid>

          <FormTwoColGrid>
            <Stack gap="xs">
              <Label htmlFor="dish-badge">Nhãn nổi bật</Label>
              <FullWidthSelectBox>
                <Select
                  value={dishBadge}
                  onValueChange={(val) => setDishBadge(parseBadgeChoice(val))}
                >
                  <SelectTrigger id="dish-badge">
                    <SelectValue>{getBadgeText(dishBadge)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Không gắn nhãn</SelectItem>
                    <SelectItem value="BEST_SELLER">Bán chạy</SelectItem>
                    <SelectItem value="HOT">Nổi bật</SelectItem>
                    <SelectItem value="NEW">Món mới</SelectItem>
                  </SelectContent>
                </Select>
              </FullWidthSelectBox>
            </Stack>
            <Stack gap="xs">
              <Label>Hình ảnh món ăn</Label>
              <DishImagePickerBox
                imageUrl={dishImageUrl}
                onChange={setDishImageUrl}
              />
            </Stack>
          </FormTwoColGrid>
        </Stack>
      </CenteredFormDialog>
    </BackofficeLayout>
  );
}

export default CatalogPage;
