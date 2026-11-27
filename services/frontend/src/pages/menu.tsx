import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { CustomerLayout } from "@/components/layout/CustomerLayout";
import {
  AddMoreDishesButton,
  CartItemCard,
  DishVisualBanner,
  EmptyCartView,
  FullPageCartBody,
  FullPageCartFooter,
  FullPageCartHeader,
  FullPageCartView,
  GridLayout,
  InlineRow,
  LargeTouchStepper,
  MenuFilterBar,
  MetricValue,
  ModalStickyFooter,
  ModifierChoiceCard,
  PageContainer,
  ReadOnlyPreviewBanner,
  ServiceRequestDialog,
  SpaciousCustomDialogContent,
  Stack,
} from "@/components/layout/LayoutPrimitives";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyContent,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { toast } from "@/components/layout/PillToaster";
import { useRestaurant } from "@/src/context/RestaurantContext";
import { restaurantService } from "@/src/services/RealRestaurantService";
import type { MenuItem } from "@/src/types/restaurant";
import { formatVnd } from "@/src/utils/formatters";

/** OOP page controller for customer QR ordering and modifier calculation. */
class MenuPageModel {
  /** Builds unique category list prefixed with Tất cả. */
  public getCategories(items: readonly MenuItem[]): readonly string[] {
    const unique = new Set<string>();
    for (const item of items) {
      unique.add(item.category);
    }
    return ["Tất cả", ...Array.from(unique)];
  }

  /** Filters menu items by selected category tab and keyword query. */
  public filterItems(
    items: readonly MenuItem[],
    category: string,
    keyword: string,
  ): readonly MenuItem[] {
    const clean = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch = category === "Tất cả" || item.category === category;
      if (!catMatch) {
        return false;
      }
      if (clean.length === 0) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(clean) ||
        item.description.toLowerCase().includes(clean)
      );
    });
  }
}

/**
 * Customer QR table ordering page supporting multi-round hotpot orders,
 * modifier customization, 1-click vouchers, and direct kitchen dispatch.
 */
function MenuPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const model = useMemo(() => new MenuPageModel(), []);
  const {
    state,
    activeQrToken,
    setActiveQrToken,
    selectedTableId,
    selectBranch,
    cart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    refreshState,
  } = useRestaurant();

  const qrTokenParam = searchParams.get("t");
  const legacyBranch = searchParams.get("branch");
  const legacyTable = searchParams.get("table");
  const [tamperBlocked, setTamperBlocked] = useState<boolean>(false);

  useEffect(() => {
    if (legacyBranch !== null || legacyTable !== null) {
      setTamperBlocked(true);
      return;
    }
    if (qrTokenParam === null) {
      setTamperBlocked(false);
      return;
    }
    async function fetchResolved() {
      const resolved = await restaurantService.resolveSessionByQrToken(
        qrTokenParam!,
      );
      if (!resolved) {
        setTamperBlocked(true);
        return;
      }
      const currentSeated = state.tables.find(
        (t) =>
          t.id === selectedTableId &&
          t.status === "OCCUPIED" &&
          t.activeSessionId !== null,
      );
      if (currentSeated && currentSeated.id !== resolved.table.id) {
        toast.error(
          `Bạn đang có phiên dùng bữa tại Bàn ${currentSeated.tableNumber}. ` +
            "Không thể chuyển bàn khi chưa thanh toán!",
        );
        setTamperBlocked(true);
        return;
      }

      setTamperBlocked(false);
      if (state.activeBranchId !== resolved.table.branchId) {
        selectBranch(resolved.table.branchId);
      }
      if (activeQrToken !== qrTokenParam && qrTokenParam !== null) {
        setActiveQrToken(qrTokenParam);
      }
      window.history.replaceState(null, "", "/menu");
    }
    fetchResolved();
  }, [
    qrTokenParam,
    legacyBranch,
    legacyTable,
    state.activeBranchId,
    state.tables,
    selectedTableId,
    activeQrToken,
    selectBranch,
    setActiveQrToken,
  ]);

  const effectiveToken = qrTokenParam ?? activeQrToken;
  const [resolvedSession, setResolvedSession] =
    useState<
      typeof restaurantService.resolveSessionByQrToken extends (
        ...args: any[]
      ) => Promise<infer R>
        ? R
        : never | null
    >(null);

  useEffect(() => {
    let cancelled = false;
    async function fetchSession() {
      if (effectiveToken.trim().length === 0) {
        setResolvedSession(null);
        return;
      }
      const result =
        await restaurantService.resolveSessionByQrToken(effectiveToken);
      if (!cancelled) {
        setResolvedSession(result);
      }
    }
    fetchSession();
    return () => {
      cancelled = true;
    };
  }, [effectiveToken]);

  const activeTable = resolvedSession?.table;

  const [category, setCategory] = useState<string>("Tất cả");
  const [keyword, setKeyword] = useState<string>("");
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [serviceCallOpen, setServiceCallOpen] = useState<boolean>(false);

  const [pickingDish, setPickingDish] = useState<MenuItem | null>(null);
  const [selectedModId, setSelectedModId] = useState<string>("");
  const [dishNote, setDishNote] = useState<string>("");
  const [dishQty, setDishQty] = useState<number>(1);

  const categories = useMemo(
    () => model.getCategories(state.menuItems),
    [model, state.menuItems],
  );
  const visibleItems = useMemo(
    () => model.filterItems(state.menuItems, category, keyword),
    [model, state.menuItems, category, keyword],
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  const currentModifier = pickingDish?.modifiers.find(
    (m) => m.id === selectedModId,
  );
  const pickingUnitPrice =
    (pickingDish?.price ?? 0) + (currentModifier?.additionalPrice ?? 0);
  const pickingTotalPrice = pickingUnitPrice * dishQty;

  /** Opens dish customization dialog preselecting the first modifier. */
  function handleOpenDishDialog(dish: MenuItem): void {
    setPickingDish(dish);
    setSelectedModId(dish.modifiers[0]?.id ?? "");
    setDishNote("");
    setDishQty(1);
  }

  /** Confirms adding customized dish into local draft cart. */
  function handleConfirmAddDish(): void {
    if (!pickingDish) {
      return;
    }
    const mod =
      pickingDish.modifiers.find((m) => m.id === selectedModId) ??
      pickingDish.modifiers[0];
    const modId = mod?.id ?? "DEFAULT";
    const modName = mod?.name ?? "Tiêu chuẩn";
    const factor = mod?.quantityFactor ?? 1;
    const unitPrice = Math.max(
      0,
      pickingDish.price + (mod?.additionalPrice ?? 0),
    );
    const cleanNote = dishNote.trim();
    const lineKey = `${pickingDish.id}::${modId}::${cleanNote}`;

    addToCart({
      lineKey,
      menuItemId: pickingDish.id,
      name: pickingDish.name,
      station: pickingDish.station,
      modifierId: modId,
      modifierName: modName,
      quantityFactor: factor,
      unitPrice,
      quantity: dishQty,
      note: cleanNote,
      imageUrl: pickingDish.imageUrl,
    });
    setPickingDish(null);
  }

  /** Submits order round directly to kitchen and clears cart on success. */
  async function handleSubmitOrder(): Promise<void> {
    if (!activeTable) {
      toast.error("Không xác định được bàn để đặt món.");
      return;
    }
    const result = await restaurantService.placeOrder({
      tableId: activeTable.id,
      items: cart,
      voucherCode: null,
      payOnlineNow: false,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    clearCart();
    setCartOpen(false);
    refreshState();
    toast.success(result.message);
    navigate("/orders");
  }

  const isSeatedSession =
    !tamperBlocked && resolvedSession !== null && activeTable !== undefined;

  const badgeTitle =
    isSeatedSession && activeTable
      ? `Bàn ${activeTable.tableNumber}`
      : undefined;

  return (
    <CustomerLayout
      isSeated={isSeatedSession}
      onOpenCart={isSeatedSession ? () => setCartOpen(true) : undefined}
      onCallService={
        isSeatedSession ? () => setServiceCallOpen(true) : undefined
      }
      tableBadgeText={badgeTitle}
    >
      <PageContainer>
        <Stack gap="lg">
          {tamperBlocked ? (
            <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UtensilsCrossed />
                </EmptyMedia>
                <EmptyTitle>
                  Liên kết QR không hợp lệ hoặc đã hết hạn
                </EmptyTitle>
                <EmptyDescription>
                  Mã QR tại bàn không hợp lệ hoặc phiên phục vụ đã kết thúc. Vui
                  lòng quét lại mã QR chính thức do nhân viên cung cấp.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  size="lg"
                  onClick={() => {
                    setTamperBlocked(false);
                    navigate("/");
                  }}
                >
                  Về Trang chủ
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <>
              {!isSeatedSession ? <ReadOnlyPreviewBanner /> : null}

              <MenuFilterBar
                categories={categories}
                activeCategory={category}
                onSelectCategory={setCategory}
                keyword={keyword}
                onKeywordChange={setKeyword}
              />

              {visibleItems.length === 0 ? (
                <Empty className="mx-auto w-full max-w-xl py-6 sm:py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <UtensilsCrossed />
                    </EmptyMedia>
                    <EmptyTitle>Không tìm thấy món phù hợp</EmptyTitle>
                    <EmptyDescription>
                      Thử xóa từ khóa hoặc chuyển sang danh mục Tất cả.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <GridLayout cols={3}>
                  {visibleItems.map((dish) => (
                    <Card key={dish.id}>
                      <CardContent>
                        <DishVisualBanner
                          category={dish.category}
                          isAvailable={dish.isAvailable}
                          imageUrl={dish.imageUrl}
                          badge={dish.badge}
                        />
                      </CardContent>
                      <CardHeader>
                        <InlineRow justify="between">
                          <Badge variant="outline">{dish.category}</Badge>
                          <Badge
                            variant={dish.isAvailable ? "secondary" : "outline"}
                          >
                            {dish.isAvailable ? "Đang bán" : "Tạm hết"}
                          </Badge>
                        </InlineRow>
                        <CardTitle>{dish.name}</CardTitle>
                        <CardDescription>{dish.description}</CardDescription>
                      </CardHeader>
                      <CardFooter>
                        <InlineRow justify="between">
                          <MetricValue>{formatVnd(dish.price)}</MetricValue>
                          {isSeatedSession ? (
                            <Button
                              size="lg"
                              disabled={!dish.isAvailable}
                              onClick={() => handleOpenDishDialog(dish)}
                            >
                              {dish.isAvailable ? "Chọn món" : "Hết món"}
                            </Button>
                          ) : null}
                        </InlineRow>
                      </CardFooter>
                    </Card>
                  ))}
                </GridLayout>
              )}
            </>
          )}
        </Stack>
      </PageContainer>

      {isSeatedSession && activeTable ? (
        <>
          <Dialog
            open={pickingDish !== null}
            onOpenChange={(open) => {
              if (!open) {
                setPickingDish(null);
              }
            }}
          >
            <SpaciousCustomDialogContent>
              <DialogHeader>
                <DialogTitle>{pickingDish?.name}</DialogTitle>
                <DialogDescription>
                  {pickingDish?.description}
                </DialogDescription>
              </DialogHeader>
              <Stack gap="md">
                <Stack gap="xs">
                  <Label>Tùy chọn định lượng / Hương vị</Label>
                  <Stack gap="xs">
                    {pickingDish?.modifiers.map((mod) => (
                      <ModifierChoiceCard
                        key={mod.id}
                        name={mod.name}
                        priceDeltaText={
                          mod.additionalPrice === 0
                            ? ""
                            : `${mod.additionalPrice > 0 ? "+" : ""}` +
                              formatVnd(mod.additionalPrice)
                        }
                        isSelected={selectedModId === mod.id}
                        onClick={() => setSelectedModId(mod.id)}
                      />
                    ))}
                  </Stack>
                </Stack>

                <InlineRow justify="between">
                  <Label>Số lượng phần ăn</Label>
                  <LargeTouchStepper
                    value={dishQty}
                    onDecrease={() => setDishQty((q) => Math.max(1, q - 1))}
                    onIncrease={() => setDishQty((q) => q + 1)}
                  />
                </InlineRow>

                <Stack gap="xs">
                  <Label htmlFor="dish-note">
                    Ghi chú riêng cho bếp (tùy chọn)
                  </Label>
                  <Textarea
                    id="dish-note"
                    placeholder="Nhập ghi chú chế biến cho bếp..."
                    value={dishNote}
                    onChange={(e) => setDishNote(e.target.value)}
                  />
                </Stack>
              </Stack>
              <ModalStickyFooter
                primaryText={`Thêm vào giỏ gọi món · ${formatVnd(pickingTotalPrice)}`}
                onPrimaryClick={handleConfirmAddDish}
                onCancelClick={() => setPickingDish(null)}
              />
            </SpaciousCustomDialogContent>
          </Dialog>

          <FullPageCartView open={cartOpen}>
            <FullPageCartHeader
              tableNumber={activeTable.tableNumber}
              itemCount={cart.length}
              onClose={() => setCartOpen(false)}
              onClearCart={clearCart}
            />

            <FullPageCartBody>
              {cart.length === 0 ? (
                <EmptyCartView onExploreMenu={() => setCartOpen(false)} />
              ) : (
                <>
                  <Stack gap="sm">
                    {cart.map((item) => (
                      <CartItemCard
                        key={item.lineKey}
                        name={item.name}
                        modifierName={item.modifierName}
                        note={item.note}
                        unitPriceText={formatVnd(item.unitPrice)}
                        totalPriceText={formatVnd(
                          item.unitPrice * item.quantity,
                        )}
                        quantity={item.quantity}
                        imageUrl={
                          item.imageUrl ??
                          state.menuItems.find((d) => d.id === item.menuItemId)
                            ?.imageUrl
                        }
                        onDecrease={() => updateCartQty(item.lineKey, -1)}
                        onIncrease={() => updateCartQty(item.lineKey, 1)}
                        onRemove={() => removeFromCart(item.lineKey)}
                      />
                    ))}
                  </Stack>

                  <AddMoreDishesButton onClick={() => setCartOpen(false)} />

                  <Separator />

                  <Stack gap="xs">
                    <InlineRow justify="between">
                      <span>Tạm tính lượt gửi bếp này</span>
                      <MetricValue>{formatVnd(subtotal)}</MetricValue>
                    </InlineRow>
                  </Stack>
                </>
              )}
            </FullPageCartBody>

            {cart.length > 0 ? (
              <FullPageCartFooter
                primaryText={`Gửi đơn xuống bếp · ${formatVnd(subtotal)}`}
                onClick={handleSubmitOrder}
              />
            ) : null}
          </FullPageCartView>

          <ServiceRequestDialog
            open={serviceCallOpen}
            onOpenChange={setServiceCallOpen}
            tableNumber={activeTable.tableNumber}
            onSubmit={async (req: string) => {
              const res = await restaurantService.createServiceCall(
                activeTable.branchId,
                activeTable.tableNumber,
                req,
              );
              if (res.ok) {
                toast.success(res.message);
                refreshState();
              } else {
                toast.error(res.message);
              }
            }}
          />
        </>
      ) : null}
    </CustomerLayout>
  );
}

export default MenuPage;
