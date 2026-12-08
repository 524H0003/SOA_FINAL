import {
  Beef,
  BellRing,
  CupSoda,
  Fish,
  Flame,
  LayoutGrid,
  Leaf,
  ShoppingBag,
  Soup,
  UtensilsCrossed,
} from "lucide-react";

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
import { CustomerLayout } from "@/src/components/layout/CustomerLayout";
import {
  CartItemCard,
  DishVisualBanner,
  EmptyCartView,
  EmptyState,
  FullPageCartBody,
  FullPageCartFooter,
  FullPageCartHeader,
  FullPageCartView,
  InlineRow,
  LargeTouchStepper,
  MetricValue,
  ModalStickyFooter,
  ModifierChoiceCard,
  PageContainer,
  ReadOnlyPreviewBanner,
  SearchField,
  ServiceRequestDialog,
  SpaciousCustomDialogContent,
  Stack,
} from "@/src/components/layout/LayoutPrimitives";
import { formatVnd } from "@/src/utils/formatters";
import { toast } from "@/src/components/layout/PillToaster";
import { resolveDishZoneStatus } from "@/src/components/pos/posTypes";
import { restaurantService } from "@/src/services/restaurantService";
import { type MenuController } from "./useMenuController";

/** Returns matching Lucide icon for each hotpot menu category item. */
function renderCategoryIcon(cat: string): React.JSX.Element {
  const cls = "size-4 sm:size-5 shrink-0";
  switch (cat) {
    case "Tất cả":
      return <LayoutGrid className={cls} />;
    case "Nước lẩu":
      return <Flame className={cls} />;
    case "Thịt nhúng":
      return <Beef className={cls} />;
    case "Hải sản":
      return <Fish className={cls} />;
    case "Viên thả lẩu":
      return <Soup className={cls} />;
    case "Rau & Nấm":
      return <Leaf className={cls} />;
    case "Đồ uống":
      return <CupSoda className={cls} />;
    default:
      return <UtensilsCrossed className={cls} />;
  }
}

/** Customer QR menu main view. */
export function MenuMainView({
  ctrl,
}: {
  /** Menu controller state and actions. */
  readonly ctrl: MenuController;
}): React.JSX.Element {
  const {
    navigate,
    state,
    refreshState,
    cart,
    updateCartQty,
    clearCart,
    removeFromCart,
    tamperBlocked,
    setTamperBlocked,
    activeTable,
    category,
    setCategory,
    keyword,
    setKeyword,
    cartOpen,
    setCartOpen,
    serviceCallOpen,
    setServiceCallOpen,
    pickingDish,
    setPickingDish,
    selectedModId,
    setSelectedModId,
    dishNote,
    setDishNote,
    dishQty,
    setDishQty,
    categories,
    visibleItems,
    branchAvailability,
    subtotal,
    pickingTotalPrice,
    handleOpenDishDialog,
    handleConfirmAddDish,
    handleSubmitOrder,
    isSeatedSession,
    badgeTitle,
  } = ctrl;
  const cartQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CustomerLayout isSeated={isSeatedSession} tableBadgeText={badgeTitle}>
      <PageContainer>
        <Stack gap="lg">
          {tamperBlocked ? (
            <EmptyState
              title="Liên kết QR không hợp lệ hoặc đã hết hạn"
              description={
                "Mã QR tại bàn không hợp lệ hoặc phiên phục vụ đã kết thúc. " +
                "Vui lòng quét lại mã QR chính thức do nhân viên cung cấp."
              }
              action={
                <Button
                  size="lg"
                  onClick={() => {
                    setTamperBlocked(false);
                    navigate("/");
                  }}
                >
                  Về Trang chủ
                </Button>
              }
            />
          ) : (
            <>
              <div
                className={
                  "grid grid-cols-1 lg:grid-cols-[1fr_minmax(0,36rem)_1fr] " +
                  "items-center gap-3"
                }
              >
                <div className="hidden lg:block" />

                <SearchField
                  fullWidth
                  placeholder="Tìm nước lẩu, thịt, hải sản..."
                  value={keyword}
                  onChange={setKeyword}
                />

                {isSeatedSession ? (
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setServiceCallOpen(true)}
                      className={
                        "flex h-10 items-center gap-1.5 rounded-full px-3.5 " +
                        "border-border/80 bg-card hover:bg-muted border " +
                        "text-foreground text-xs font-semibold sm:text-sm " +
                        "cursor-pointer shadow-xs transition-all active:scale-95"
                      }
                      aria-label="Gọi phục vụ"
                    >
                      <BellRing className="size-4 text-orange-600" />
                      <span>Gọi phục vụ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCartOpen(true)}
                      className={
                        "flex h-10 items-center gap-1.5 px-4 sm:gap-2 " +
                        "rounded-full text-xs font-bold sm:text-sm " +
                        "shadow-xs transition-all active:scale-95 " +
                        "cursor-pointer " +
                        (cartQty > 0
                          ? "bg-orange-500 text-white hover:bg-orange-600"
                          : "bg-primary text-primary-foreground " +
                            "hover:bg-primary/90")
                      }
                    >
                      <ShoppingBag className="size-4" />
                      <span>Giỏ{cartQty > 0 ? ` (${cartQty})` : ""}</span>
                      {cartQty > 0 ? (
                        <span className="hidden font-extrabold sm:inline">
                          · {formatVnd(subtotal)}
                        </span>
                      ) : null}
                    </button>
                  </div>
                ) : (
                  <div className="hidden lg:block" />
                )}
              </div>

              <div className="flex items-start gap-3 sm:gap-6">
                <aside
                  aria-label="Danh mục món ăn"
                  className={
                    "sticky top-20 flex w-32 shrink-0 sm:w-56 lg:w-60 " +
                    "max-h-[calc(100dvh-10rem)] flex-col gap-1.5 sm:gap-2 " +
                    "border-border/60 overflow-y-auto border-r pr-2 sm:pr-4"
                  }
                >
                  {categories.map((cat) => {
                    const isActive = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={
                          "h-11 w-full rounded-full px-3 sm:h-12 sm:px-4 " +
                          "flex items-center gap-2.5 text-left sm:gap-3 " +
                          "cursor-pointer text-xs transition-all sm:text-[15px] " +
                          (isActive
                            ? "bg-primary text-primary-foreground " +
                              "font-bold shadow-sm"
                            : "text-foreground/80 hover:bg-muted/80 " +
                              "hover:text-foreground font-semibold")
                        }
                      >
                        {renderCategoryIcon(cat)}
                        <span className="truncate">{cat}</span>
                      </button>
                    );
                  })}

                  {!isSeatedSession ? (
                    <div className="border-border/60 mt-3 border-t pt-3">
                      <ReadOnlyPreviewBanner />
                    </div>
                  ) : null}
                </aside>

                <div className="min-w-0 flex-1">
                  {visibleItems.length === 0 ? (
                    <EmptyState
                      title="Không tìm thấy món phù hợp"
                      description={
                        "Thử xóa từ khóa hoặc chuyển sang danh mục Tất cả."
                      }
                    />
                  ) : (
                    <div
                      className={
                        "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 " +
                        "gap-3 sm:gap-4"
                      }
                    >
                      {visibleItems.map((dish) => {
                        const avail = branchAvailability.find(
                          (a) => a.menuItemId === dish.id,
                        );
                        const zoneStatus = resolveDishZoneStatus(dish, avail);
                        return (
                          <Card key={dish.id}>
                            <CardContent>
                              <DishVisualBanner
                                category={dish.category}
                                isAvailable={zoneStatus.canOrder}
                                imageUrl={dish.imageUrl}
                                badge={dish.badge}
                              />
                            </CardContent>
                            <CardHeader>
                              <InlineRow justify="between">
                                <Badge variant="outline">{dish.category}</Badge>
                                <Badge
                                  variant={
                                    zoneStatus.canOrder
                                      ? zoneStatus.tone === "low"
                                        ? "secondary"
                                        : "default"
                                      : "destructive"
                                  }
                                >
                                  {avail || !dish.isAvailable
                                    ? zoneStatus.label
                                    : "Đang bán"}
                                </Badge>
                              </InlineRow>
                              <CardTitle>{dish.name}</CardTitle>
                              <CardDescription>
                                {dish.description}
                              </CardDescription>
                            </CardHeader>
                            <CardFooter>
                              <InlineRow justify="between">
                                <MetricValue>
                                  {formatVnd(dish.price)}
                                </MetricValue>
                                {isSeatedSession ? (
                                  <Button
                                    size="lg"
                                    disabled={!zoneStatus.canOrder}
                                    onClick={() => handleOpenDishDialog(dish)}
                                  >
                                    {zoneStatus.canOrder ? "Chọn món" : "Hết món"}
                                  </Button>
                                ) : null}
                              </InlineRow>
                            </CardFooter>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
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
                {(() => {
                  const visibleMods = (pickingDish?.modifiers ?? []).filter(
                    (m) =>
                      !(m.name === "Tiêu chuẩn" && m.additionalPrice === 0),
                  );
                  if (visibleMods.length === 0) {
                    return null;
                  }
                  return (
                    <Stack gap="xs">
                      <Label>Tùy chọn thêm</Label>
                      <Stack gap="xs">
                        {visibleMods.map((mod) => (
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
                            onClick={() =>
                              setSelectedModId(
                                selectedModId === mod.id ? "" : mod.id,
                              )
                            }
                          />
                        ))}
                      </Stack>
                    </Stack>
                  );
                })()}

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
            onSubmit={async (req) => {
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
