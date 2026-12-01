import { Edit3, Plus, Search, X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CatalogDishEditor,
  getBadgeText,
  type DishBadgeChoice,
} from "@/components/catalog/CatalogDishEditor";
import { BackofficeLayout } from "@/components/layout/BackofficeLayout";
import {
  CenteredCell,
  DishThumbnailCell,
  InlineRow,
  LargeTableBox,
  MetricValue,
  PageContainer,
  PaginationBar,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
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

const CATALOG_ITEMS_PER_PAGE = 7;

const STANDARD_CATEGORIES: readonly string[] = [
  "Nước lẩu",
  "Thịt nhúng",
  "Hải sản",
  "Viên thả lẩu",
  "Rau & Nấm",
  "Đồ ăn kèm",
  "Đồ uống",
];

/**
 * Branch and Menu management page: Branch Managers toggle instant ON/OFF item
 * availability, while System Admins create/edit dishes, photos, and prices.
 */
function CatalogPage(): React.JSX.Element {
  const { state, currentUser, refreshState } = useRestaurant();

  const canEditCatalog =
    currentUser.role === "ADMIN" ||
    hasBitPermission(currentUser.bitmask, PERMISSIONS.USER_WRITE);

  const [draftQuery, setDraftQuery] = useState<string>("");
  const [submittedQuery, setSubmittedQuery] = useState<string>("");
  const [page, setPage] = useState<number>(1);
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

  /** Opens editor view to create a new dish or edit an existing one. */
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
  async function handleSaveDish(): Promise<void> {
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
    const res = await restaurantService.upsertMenuItem({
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

  /** Submits search keyword to filter menu catalog. */
  function handleSubmitSearch(): void {
    setSubmittedQuery(draftQuery);
    setPage(1);
  }

  /** Clears search keywords and resets pagination. */
  function handleClearSearch(): void {
    setDraftQuery("");
    setSubmittedQuery("");
    setPage(1);
  }

  const filteredMenu = state.menuItems.filter((m) => {
    const q = submittedQuery.trim().toLowerCase();
    return q.length === 0 || m.name.toLowerCase().includes(q);
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMenu.length / CATALOG_ITEMS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const pagedMenu = filteredMenu.slice(
    (safePage - 1) * CATALOG_ITEMS_PER_PAGE,
    safePage * CATALOG_ITEMS_PER_PAGE,
  );

  const categoryChoices = STANDARD_CATEGORIES.includes(dishCat)
    ? STANDARD_CATEGORIES
    : [...STANDARD_CATEGORIES, dishCat];

  return (
    <BackofficeLayout
      sectionTitle="Thực đơn món ăn"
      requiredBit={PERMISSIONS.MENU_MANAGE}
    >
      <PageContainer>
        {dishModalOpen ? (
          <CatalogDishEditor
            editingId={editingId}
            dishName={dishName}
            dishCat={dishCat}
            categoryChoices={categoryChoices}
            dishStation={dishStation}
            dishPrice={dishPrice}
            dishDesc={dishDesc}
            dishImageUrl={dishImageUrl}
            dishBadge={dishBadge}
            dishErrors={dishErrors}
            onDishNameChange={(val) => {
              setDishName(val);
              setDishErrors((prev) => {
                const next = new Map(prev);
                next.delete("name");
                return next;
              });
            }}
            onDishCatChange={setDishCat}
            onDishStationChange={setDishStation}
            onDishPriceChange={(val) => {
              setDishPrice(val);
              setDishErrors((prev) => {
                const next = new Map(prev);
                next.delete("price");
                return next;
              });
            }}
            onDishDescChange={setDishDesc}
            onDishImageUrlChange={setDishImageUrl}
            onDishBadgeChange={setDishBadge}
            onBack={() => setDishModalOpen(false)}
            onSave={() => void handleSaveDish()}
          />
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center">
                  <Search
                    className={
                      "text-muted-foreground absolute left-3.5 size-4 " +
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
                    className="h-11 w-full rounded-full pr-9 pl-10"
                  />
                  {draftQuery.length > 0 || submittedQuery.length > 0 ? (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa"
                      onClick={handleClearSearch}
                      className={
                        "text-muted-foreground absolute right-3 " +
                        "hover:text-foreground cursor-pointer"
                      }
                    >
                      <X className="size-4" />
                    </button>
                  ) : null}
                </div>

                <InlineRow>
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
              <Stack gap="md">
                {filteredMenu.length === 0 ? (
                  <Empty className="py-10">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Search />
                      </EmptyMedia>
                      <EmptyTitle>Không tìm thấy món ăn phù hợp</EmptyTitle>
                      <EmptyDescription>
                        Thử đổi từ khóa tìm kiếm hoặc xóa bộ lọc.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <>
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
                          {pagedMenu.map((dish) => (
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

                    <PaginationBar
                      currentPage={safePage}
                      totalPages={totalPages}
                      onPageChange={setPage}
                    />
                  </>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </BackofficeLayout>
  );
}

export default CatalogPage;
