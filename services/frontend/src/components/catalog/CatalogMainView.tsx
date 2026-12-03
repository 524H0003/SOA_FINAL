import {
  ArrowLeft,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  DishImagePickerBox,
  DishThumbnailCell,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  PageContainer,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { restaurantService } from "@/src/services/RealRestaurantService";
import { PERMISSIONS } from "@/src/types/restaurant";
import { formatVnd, getStationLabel } from "@/src/utils/formatters";
import { getBadgeText, parseBadgeChoice, parseStation, STANDARD_CATEGORIES, type CatalogController } from "./useCatalogController";

/** Catalog management main view. */
export function CatalogMainView({ ctrl }: { readonly ctrl: CatalogController }): React.JSX.Element {
  const {
    refreshState, canEditCatalog,
    draftQuery, setDraftQuery, submittedQuery,
    categoryFilter, setCategoryFilter,
    dishModalOpen, setDishModalOpen, editingId,
    dishName, setDishName, dishCat, setDishCat,
    dishStation, setDishStation, dishPrice, setDishPrice,
    dishDesc, setDishDesc, dishImageUrl, setDishImageUrl,
    dishBadge, setDishBadge, dishErrors, setDishErrors,
    openDishEditor, handleSaveDish, handleDeleteDish, handleSubmitSearch, handleClearSearch,
    filteredMenu, categoryChoices,
  } = ctrl;
  return (
    <BackofficeLayout
      sectionTitle="Thực đơn món ăn"
      requiredBit={PERMISSIONS.MENU_MANAGE}
    >
      <PageContainer>
        {dishModalOpen ? (
          <Stack gap="lg">
            <InlineRow justify="between">
              <Button
                variant="outline"
                onClick={() => setDishModalOpen(false)}
              >
                <ArrowLeft />
                Quay lại thực đơn
              </Button>
              <Button onClick={handleSaveDish}>Lưu thông tin món</Button>
            </InlineRow>

            <Card>
              <CardHeader>
                <CardTitle>
                  {editingId
                    ? `Chỉnh sửa món ăn — ${dishName || "Món ăn"}`
                    : "Thêm món lẩu mới"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  <Stack gap="xs">
                    <Label>Hình ảnh món ăn</Label>
                    <DishImagePickerBox
                      imageUrl={dishImageUrl}
                      onChange={setDishImageUrl}
                    />
                  </Stack>

                  <div className="lg:col-span-2">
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
                              onValueChange={(v) =>
                                setDishStation(parseStation(v))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue>
                                  {getStationLabel(dishStation)}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="HOT_POT">
                                  Bếp Nóng (Nước lẩu)
                                </SelectItem>
                                <SelectItem value="COLD_PREP">
                                  Bếp Lạnh (Thịt & Hải sản)
                                </SelectItem>
                                <SelectItem value="BAR">
                                  Quầy Bar & Đồ uống
                                </SelectItem>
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
                          <Label htmlFor="dish-badge">Nhãn nổi bật</Label>
                          <FullWidthSelectBox>
                            <Select
                              value={dishBadge}
                              onValueChange={(val) =>
                                setDishBadge(parseBadgeChoice(val))
                              }
                            >
                              <SelectTrigger id="dish-badge">
                                <SelectValue>
                                  {getBadgeText(dishBadge)}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="NONE">
                                  Không gắn nhãn
                                </SelectItem>
                                <SelectItem value="BEST_SELLER">
                                  Bán chạy
                                </SelectItem>
                                <SelectItem value="HOT">Nổi bật</SelectItem>
                                <SelectItem value="NEW">Món mới</SelectItem>
                              </SelectContent>
                            </Select>
                          </FullWidthSelectBox>
                        </Stack>
                      </FormTwoColGrid>

                      <Stack gap="xs">
                        <Label htmlFor="dish-desc">Mô tả ngắn</Label>
                        <Input
                          id="dish-desc"
                          placeholder="Nhập mô tả món ăn..."
                          value={dishDesc}
                          onChange={(e) => setDishDesc(e.target.value)}
                        />
                      </Stack>
                    </Stack>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Stack>
        ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1 flex items-center">
                <Search
                  className={
                    "size-4 text-muted-foreground absolute left-3.5 " +
                    "pointer-events-none"
                  }
                />
                <Input
                  value={draftQuery}
                  onChange={(e) => setDraftQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmitSearch();
                    }
                  }}
                  placeholder="Nhập tên món ăn cần tìm rồi bấm Tìm kiếm..."
                  className="h-11 rounded-full pl-10 pr-9 w-full"
                />
                {draftQuery.length > 0 || submittedQuery.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={handleClearSearch}
                    className={
                      "absolute right-3 text-muted-foreground " +
                      "hover:text-foreground cursor-pointer"
                    }
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>

              <InlineRow>
                <Select
                  value={categoryFilter}
                  onValueChange={(val) => {
                    if (val) {
                      setCategoryFilter(val);
                    }
                  }}
                >
                  <SelectTrigger className="h-11 w-[180px]">
                    <SelectValue>
                      {categoryFilter === "ALL"
                        ? "Tất cả danh mục"
                        : categoryFilter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Tất cả danh mục</SelectItem>
                    {STANDARD_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={handleSubmitSearch}
                >
                  <Search />
                  Tìm kiếm
                </Button>
                {canEditCatalog ? (
                  <Button size="lg" onClick={() => openDishEditor()}>
                    <Plus />
                    Thêm món mới
                  </Button>
                ) : null}
              </InlineRow>
            </div>
          </CardHeader>
          <CardContent>
            <div className="max-h-[65vh] overflow-y-auto rounded-xl border border-border">
              <LargeTableBox>
                <Table>
                        <TableHeader className="sticky top-0 z-10 bg-stone-50">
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
                          {filteredMenu.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={canEditCatalog ? 7 : 6}>
                                <strong>Không tìm thấy món ăn phù hợp</strong>
                                <p>
                                  Thử đổi từ khóa tìm kiếm hoặc xóa bộ lọc.
                                </p>
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredMenu.map((dish) => (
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
                                    onCheckedChange={async () => {
                                      await restaurantService.toggleMenuItemAvailability(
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
                                    <InlineRow gap="xs">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openDishEditor(dish)}
                                      >
                                        <Edit3 />
                                        Sửa
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        aria-label={`Xóa ${dish.name}`}
                                        onClick={() => void handleDeleteDish(dish)}
                                      >
                                        <Trash2 />
                                        Xóa
                                      </Button>
                                    </InlineRow>
                                  </CenteredCell>
                                </TableCell>
                              ) : null}
                            </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </LargeTableBox>
            </div>
          </CardContent>
        </Card>
        )}
      </PageContainer>
    </BackofficeLayout>
  );
}
