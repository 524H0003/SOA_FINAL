import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CenteredCell,
  CenteredFormDialog,
  DishThumbnailCell,
  EmptyState,
  FormFieldError,
  FormTwoColGrid,
  FullWidthSelectBox,
  InlineRow,
  LargeTableBox,
  MetricValue,
  MutedText,
  Stack,
  SurfaceBox,
} from "@/src/components/layout/LayoutPrimitives";
import type {
  BomItem,
  Ingredient,
  KitchenStation,
  MenuItem,
} from "@/src/types/restaurant";
import { getStationLabel } from "@/src/utils/formatters";

/** Props for redesigned modern BOM Catalog Configuration view. */
export interface BomCatalogViewProps {
  /** Full menu catalog. */
  readonly menuItems: readonly MenuItem[];
  /** Available ingredients for BOM assignment. */
  readonly ingredientPool: readonly Ingredient[];
  /** Saves updated BOM list for a dish. */
  readonly onUpdateMenuBom: (
    menuId: string,
    bom: readonly BomItem[],
  ) => void;
}

const ITEMS_PER_PAGE = 7;

/** Modern BOM management view with search, station filter, & detail editor. */
export function BomCatalogView({
  menuItems,
  ingredientPool,
  onUpdateMenuBom,
}: BomCatalogViewProps): React.JSX.Element {
  const [query, setQuery] = useState<string>("");
  const [stationFilter, setStationFilter] = useState<"ALL" | KitchenStation>(
    "ALL",
  );
  const [page, setPage] = useState<number>(1);
  const [activeDishId, setActiveDishId] = useState<string | null>(null);

  const [lineModalOpen, setLineModalOpen] = useState<boolean>(false);
  const [bomIngId, setBomIngId] = useState<string>("");
  const [bomQty, setBomQty] = useState<string>("");
  const [editingExisting, setEditingExisting] = useState<boolean>(false);
  const [lineErrors, setLineErrors] = useState<Map<string, string>>(
    () => new Map<string, string>(),
  );

  const cleanQuery = query.trim().toLowerCase();
  const filtered = menuItems.filter((m) => {
    const matchStation =
      stationFilter === "ALL" || m.station === stationFilter;
    const matchQuery =
      cleanQuery.length === 0 || m.name.toLowerCase().includes(cleanQuery);
    return matchStation && matchQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * ITEMS_PER_PAGE;
  const paged = filtered.slice(sliceStart, sliceStart + ITEMS_PER_PAGE);

  const activeDish = menuItems.find((m) => m.id === activeDishId);
  const selectedIng = ingredientPool.find((i) => i.id === bomIngId);

  const stations: readonly {
    /** Station key. */
    readonly id: "ALL" | KitchenStation;
    /** Display label. */
    readonly label: string;
  }[] = [
    { id: "ALL", label: "Tất cả trạm" },
    { id: "HOT_POT", label: "Bếp Nóng" },
    { id: "COLD_PREP", label: "Bếp Lạnh" },
    { id: "BAR", label: "Quầy Bar" },
  ];

  /** Opens nested modal to add or edit an ingredient inside active dish BOM. */
  function openLineEditor(existing?: BomItem): void {
    if (existing) {
      setBomIngId(existing.ingredientId);
      setBomQty(String(existing.baseQuantity));
      setEditingExisting(true);
    } else {
      setBomIngId("");
      setBomQty("");
      setEditingExisting(false);
    }
    setLineErrors(new Map<string, string>());
    setLineModalOpen(true);
  }

  /** Validates and saves ingredient consumption into active dish BOM. */
  function handleSaveLine(): void {
    if (!activeDish) {
      return;
    }
    const nextErrors = new Map<string, string>();
    const ing = ingredientPool.find((i) => i.id === bomIngId);
    if (!ing) {
      nextErrors.set("ingId", "Vui lòng chọn nguyên liệu.");
    }
    const qtyVal = Number(bomQty);
    if (bomQty.trim().length === 0 || Number.isNaN(qtyVal) || qtyVal <= 0) {
      nextErrors.set("qty", "Vui lòng nhập định lượng (> 0).");
    }
    if (nextErrors.size > 0 || !ing) {
      setLineErrors(nextErrors);
      return;
    }
    const filteredBom = activeDish.bom.filter((b) => b.ingredientId !== ing.id);
    onUpdateMenuBom(activeDish.id, [
      ...filteredBom,
      {
        ingredientId: ing.id,
        ingredientName: ing.name,
        baseQuantity: qtyVal,
        unit: ing.unit,
      },
    ]);
    setLineModalOpen(false);
  }

  /** Removes one ingredient line from active dish BOM. */
  function handleRemoveLine(ingId: string): void {
    if (!activeDish) {
      return;
    }
    onUpdateMenuBom(
      activeDish.id,
      activeDish.bom.filter((b) => b.ingredientId !== ingId),
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <Stack gap="md">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full">
              <div className="relative flex-1 flex items-center">
                <Search
                  className={
                    "size-4 text-muted-foreground absolute left-3.5 " +
                    "pointer-events-none"
                  }
                />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm món ăn cần cấu hình định mức BOM..."
                  className="h-10 rounded-full pl-9 pr-9 w-full"
                />
                {query.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa"
                    onClick={() => {
                      setQuery("");
                      setPage(1);
                    }}
                    className={
                      "absolute right-3 text-muted-foreground " +
                      "hover:text-foreground cursor-pointer"
                    }
                  >
                    <X className="size-4" />
                  </button>
                ) : null}
              </div>
              <Button size="lg" variant="secondary" onClick={() => setPage(1)}>
                <Search />
                Tìm kiếm
              </Button>
            </div>

            <InlineRow>
              {stations.map((st) => (
                <Button
                  key={st.id}
                  size="sm"
                  variant={stationFilter === st.id ? "default" : "outline"}
                  onClick={() => {
                    setStationFilter(st.id);
                    setPage(1);
                  }}
                >
                  {st.label}
                </Button>
              ))}
            </InlineRow>
          </Stack>
        </CardHeader>

        <CardContent className="min-h-[480px] flex flex-col justify-between gap-4">
          {paged.length === 0 ? (
            <EmptyState
              title="Không tìm thấy món ăn phù hợp"
              description="Thử chọn trạm khác hoặc đổi từ khóa tìm kiếm."
            />
          ) : (
            <LargeTableBox>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Món ăn</TableHead>
                    <TableHead>Danh mục</TableHead>
                    <TableHead>Trạm bếp</TableHead>
                    <TableHead>
                      <CenteredCell>Số nguyên liệu BOM</CenteredCell>
                    </TableHead>
                    <TableHead>
                      <CenteredCell>Thao tác</CenteredCell>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((dish) => (
                    <TableRow key={dish.id}>
                      <TableCell>
                        <DishThumbnailCell
                          name={dish.name}
                          imageUrl={dish.imageUrl}
                        />
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{dish.category}</Badge>
                      </TableCell>
                      <TableCell>{getStationLabel(dish.station)}</TableCell>
                      <TableCell>
                        <CenteredCell>
                          <Badge variant="secondary">
                            {dish.bom.length} nguyên liệu
                          </Badge>
                        </CenteredCell>
                      </TableCell>
                      <TableCell>
                        <CenteredCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActiveDishId(dish.id)}
                          >
                            <Pencil />
                            Cấu hình BOM
                          </Button>
                        </CenteredCell>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </LargeTableBox>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between pt-1">
              <MutedText>
                Trang {safePage} / {totalPages} ({filtered.length} món)
              </MutedText>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                  aria-label="Trang trước"
                >
                  <ChevronLeft />
                </Button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => (
                    <Button
                      key={num}
                      size="sm"
                      variant={num === safePage ? "default" : "outline"}
                      onClick={() => setPage(num)}
                    >
                      {num}
                    </Button>
                  ),
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                  aria-label="Trang sau"
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <CenteredFormDialog
        open={activeDish !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            setActiveDishId(null);
          }
        }}
        size="lg"
        title={`Định mức BOM — ${activeDish?.name ?? ""}`}
        description="Quy định lượng nguyên liệu tiêu hao chuẩn cho 1 phần món."
        footer={
          <Button onClick={() => openLineEditor()}>
            <Plus />
            Thêm nguyên liệu
          </Button>
        }
      >
        <Stack gap="sm">
          {!activeDish || activeDish.bom.length === 0 ? (
            <EmptyState
              title="Chưa có nguyên liệu định mức"
              description="Bấm Thêm nguyên liệu để thiết lập công thức trừ kho."
            />
          ) : (
            activeDish.bom.map((b) => (
              <SurfaceBox key={b.ingredientId}>
                <InlineRow justify="between">
                  <Stack gap="xs">
                    <strong>{b.ingredientName}</strong>
                    <MetricValue>
                      {b.baseQuantity} {b.unit}
                    </MetricValue>
                  </Stack>
                  <InlineRow>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openLineEditor(b)}
                    >
                      <Pencil />
                      Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveLine(b.ingredientId)}
                    >
                      <Trash2 />
                      Xóa
                    </Button>
                  </InlineRow>
                </InlineRow>
              </SurfaceBox>
            ))
          )}
        </Stack>
      </CenteredFormDialog>

      <CenteredFormDialog
        open={lineModalOpen}
        onOpenChange={setLineModalOpen}
        title={
          editingExisting
            ? `Sửa định lượng — ${activeDish?.name ?? ""}`
            : `Thêm nguyên liệu — ${activeDish?.name ?? ""}`
        }
        description="Hệ thống giữ chỗ và khấu trừ kho theo đúng định lượng này."
        footer={<Button onClick={handleSaveLine}>Lưu định mức</Button>}
      >
        <FormTwoColGrid>
          <Stack gap="xs">
            <Label>Nguyên liệu</Label>
            <FullWidthSelectBox>
              <Select
                value={bomIngId}
                disabled={editingExisting}
                onValueChange={(val) => {
                  if (val !== null) {
                    setBomIngId(val);
                    setLineErrors((p) => {
                      const n = new Map(p);
                      n.delete("ingId");
                      return n;
                    });
                  }
                }}
              >
                <SelectTrigger aria-invalid={lineErrors.has("ingId")}>
                  <SelectValue>
                    {selectedIng
                      ? `${selectedIng.name} (${selectedIng.unit})`
                      : "Chọn nguyên liệu..."}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {ingredientPool.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} ({i.unit})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FullWidthSelectBox>
            <FormFieldError message={lineErrors.get("ingId")} />
          </Stack>
          <Stack gap="xs">
            <Label htmlFor="bom-line-qty">
              Định lượng {selectedIng ? `(${selectedIng.unit})` : ""}
            </Label>
            <Input
              id="bom-line-qty"
              type="number"
              step="0.05"
              min="0"
              placeholder="Nhập định lượng..."
              aria-invalid={lineErrors.has("qty")}
              value={bomQty}
              onChange={(e) => {
                setBomQty(e.target.value);
                setLineErrors((p) => {
                  const n = new Map(p);
                  n.delete("qty");
                  return n;
                });
              }}
            />
            <FormFieldError message={lineErrors.get("qty")} />
          </Stack>
        </FormTwoColGrid>
      </CenteredFormDialog>
    </>
  );
}
